# AI Interview Automation - Codebase Index

**Project**: AI Interview Automation Platform  
**Type**: Full-stack Application (Node.js Backend + Next.js Frontend)  
**Created**: February 3, 2026

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Directory Structure](#directory-structure)
3. [Backend Architecture](#backend-architecture)
4. [Frontend Architecture](#frontend-architecture)
5. [Key Files Reference](#key-files-reference)
6. [Data Flow](#data-flow)
7. [Dependencies](#dependencies)
8. [Environment Configuration](#environment-configuration)

---

## Project Overview

This is an **AI-powered technical interview automation system** that orchestrates candidate interviews through a voice-based pipeline:

- **Frontend**: Next.js application for candidate application submission
- **Backend**: Node.js/Express server handling voice orchestration, TTS/STT, and interview scoring
- **Orchestration**: n8n workflow triggers question generation via LLM and initiates backend calls
- **External Services**: 
  - Twilio: Phone call handling and recording
  - ElevenLabs: Text-to-speech and speech-to-text
  - OpenAI: Interview scoring via LLM

---

## Directory Structure

```
Backend_n8n/
├── README.md                              # High-level project overview
├── TECHNICAL_DOCUMENTATION.md             # Detailed system architecture and API contracts
├── CODEBASE_INDEX.md                      # This file
│
├── backend/
│   ├── package.json                       # Node.js dependencies and scripts
│   ├── README.md                          # Backend setup instructions
│   ├── test_flow.js                       # Integration test script (mock mode)
│   ├── audio/                             # Directory for cached TTS audio files
│   └── src/
│       ├── config.js                      # Environment configuration management
│       ├── server.js                      # Express app initialization and middleware
│       ├── models/
│       │   └── interview.model.js         # In-memory interview data model
│       ├── routes/
│       │   └── interview.routes.js        # API endpoint definitions
│       ├── services/
│       │   ├── call.service.js            # Twilio call initiation and TwiML generation
│       │   ├── elevenlabs.service.js      # TTS and STT API interactions
│       │   ├── scheduler.service.js       # Interview scheduling orchestration
│       │   └── scoring.service.js         # LLM-based interview evaluation
│       └── utils/
│           └── prompts.js                 # LLM prompts for interview scoring
│
└── frontend/
    ├── package.json                       # React/Next.js dependencies
    ├── components/
    │   └── ApplicationForm.jsx             # Candidate application form component
    ├── pages/
    │   ├── index.js                       # Homepage/landing page
    │   └── apply.js                       # Application page wrapper
    └── services/
        └── submitApplication.js           # n8n webhook submission service
```

---

## Backend Architecture

### Purpose
Handles real-time voice interview orchestration, audio processing, and scoring.

### Core Modules

#### **1. Entry Point: `src/server.js`**
- Initializes Express application
- Configures CORS and body parsing middleware
- Mounts routes and health check endpoint
- Listens on configured port

#### **2. Configuration: `src/config.js`**
Loads and validates environment variables:
- **Twilio**: Account SID, Auth Token, Phone Number
- **ElevenLabs**: API Key, Voice ID
- **OpenAI**: API Key, Model selection
- **n8n**: Result webhook URL
- **Server**: Port and Public URL

**Key Variables**:
```javascript
config.port              // Server port (default: 5000)
config.serverUrl         // Public URL for webhook callbacks
config.twilio.*          // Twilio credentials
config.elevenLabs.*      // ElevenLabs credentials
config.llm.*             // OpenAI configuration
config.n8n.webhookUrl   // n8n callback URL
```

#### **3. Data Model: `src/models/interview.model.js`**
In-memory data store for interview sessions.

**Interview Object Structure**:
```javascript
{
  interview_id: "uuid",           // Unique identifier
  candidate_name: "string",       // Candidate name
  email: "string",                // Email address
  phone: "string",                // Phone in E.164 format
  job_role: "string",             // Position applied for
  questions: ["array"],           // Interview questions
  answers: ["array"],             // Recorded answers with transcripts
  transcript: "string",           // Combined full transcript
  score: number || null,          // Final score (0-100)
  recommendation: "string",       // pass | reject | review
  status: "string",               // scheduled | calling | in-progress | completing | completed | failed
  currentQuestionIndex: number,   // Current question being asked
  retryCount: number,             // Retry counter for silence detection
  timestamps: {
    created_at: "date",
    updated_at: "date"
  }
}
```

**API Methods**:
- `create(data)`: Creates new interview record
- `findById(id)`: Retrieves interview by ID
- `update(id, updates)`: Updates specific fields
- `addAnswer(id, answerData)`: Appends candidate answer

#### **4. Routes: `src/routes/interview.routes.js`**
Defines all API endpoints.

**Endpoints**:

| Method | Endpoint | Source | Purpose |
|--------|----------|--------|---------|
| POST | `/schedule-interview` | n8n | Creates interview and initiates call |
| POST | `/voice/:interviewId` | Twilio | Plays question and records answer |
| POST | `/record/:interviewId` | Twilio | Processes recording, advances question |
| GET/POST | `/audio/:interviewId/question/:index` | Twilio | Serves TTS audio for questions |
| GET/POST | `/audio/retry_prompt` | Twilio | Serves "repeat your answer" prompt |
| GET/POST | `/audio/goodbye` | Twilio | Serves goodbye message |

#### **5. Services**

##### **call.service.js** - Twilio Integration
Manages outbound calls and TwiML generation.

**Key Functions**:
- `initiateCall(to, interviewId)`: Makes outbound call via Twilio API
- `generateQuestionTwiML(text, interviewId)`: Creates TwiML for Q&A flow
- `generateEndInterviewTwiML()`: Creates TwiML for interview conclusion

**Features**:
- E.164 phone number validation
- Status callback configuration
- Mock mode support for testing
- Error handling and logging

##### **elevenlabs.service.js** - Audio Processing
Handles text-to-speech and speech-to-text operations.

**Key Functions**:
- `textToSpeech(text, filenameKey)`: Converts question text to MP3 audio with caching
- `speechToText(audioUrl)`: Transcribes Twilio recording URL to text

**Features**:
- Local filesystem caching of generated audio
- Configurable voice and stability settings
- Audio model selection (turbo v2 for low latency)
- Mock mode for testing

**Cache Location**: `backend/audio/` directory

##### **scheduler.service.js** - Interview Orchestration
Coordinates interview setup and call initiation.

**Key Functions**:
- `scheduleInterview(candidateData)`: Creates interview record and triggers call

**Flow**:
1. Creates interview record in data model
2. Calls Twilio to initiate outbound call
3. Updates interview status
4. Returns interview object to caller

##### **scoring.service.js** - LLM Evaluation
Scores completed interviews using OpenAI.

**Key Functions**:
- `scoreInterview(interview)`: Evaluates full transcript via LLM

**Output Format**:
```javascript
{
  score: number,                  // 0-100 total score
  technical_score: number,        // 0-100
  communication_score: number,    // 0-100
  confidence_score: number,       // 0-100
  strengths: ["array"],           // Identified strengths
  weaknesses: ["array"],          // Areas for improvement
  recommendation: "pass|reject|review",
  summary: "string"               // Brief performance summary
}
```

#### **6. Utilities: `src/utils/prompts.js`**
System prompts for LLM interaction.

**Available Prompts**:
- `SCORING_PROMPT`: Evaluates interview transcript against weighted criteria
  - Technical Knowledge: 60%
  - Communication Skills: 20%
  - Confidence: 20%

---

## Frontend Architecture

### Purpose
Provides user interface for job candidates to submit applications.

### Components

#### **1. Pages**

##### **pages/index.js** - Homepage
- Landing/index page
- Navigation entry point

##### **pages/apply.js** - Application Page
- Wraps ApplicationForm component
- Provides page layout and styling
- Sets page title and metadata

#### **2. Components**

##### **components/ApplicationForm.jsx**
Candidate application form with real-time validation and status management.

**Form Fields**:
- **Name**: Required text input
- **Email**: Required email input
- **Phone**: Required tel input (E.164 format, e.g., +1234567890)
- **Job Role**: Required text input

**States**:
- `idle`: Initial state
- `submitting`: Form being submitted
- `success`: Application accepted
- `error`: Submission failed

**Features**:
- Controlled component form handling
- Real-time field updates
- Submit button disabled during submission
- Success/error feedback messages
- Automatic status message on success: "You'll receive a call shortly"

#### **3. Services**

##### **services/submitApplication.js**
Handles API communication with n8n webhook.

**Function**:
```javascript
submitApplication(formData)
  - Input: { name, email, phone, job_role }
  - Output: Promise<Response>
  - Destination: process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL
  - Method: POST (axios)
```

**Configuration**:
- Reads webhook URL from `NEXT_PUBLIC_N8N_WEBHOOK_URL` environment variable
- Throws error if webhook URL not configured
- Logs errors to console

---

## Key Files Reference

### Backend Files

| File | Lines | Purpose |
|------|-------|---------|
| [backend/src/server.js](backend/src/server.js) | 25 | Express app setup |
| [backend/src/config.js](backend/src/config.js) | 40 | Environment configuration |
| [backend/src/models/interview.model.js](backend/src/models/interview.model.js) | 101 | Interview data model |
| [backend/src/routes/interview.routes.js](backend/src/routes/interview.routes.js) | 296 | All API routes |
| [backend/src/services/call.service.js](backend/src/services/call.service.js) | 95 | Twilio integration |
| [backend/src/services/elevenlabs.service.js](backend/src/services/elevenlabs.service.js) | 100 | TTS/STT operations |
| [backend/src/services/scheduler.service.js](backend/src/services/scheduler.service.js) | 35 | Interview scheduling |
| [backend/src/services/scoring.service.js](backend/src/services/scoring.service.js) | 60 | LLM scoring |
| [backend/src/utils/prompts.js](backend/src/utils/prompts.js) | 35 | LLM prompts |
| [backend/test_flow.js](backend/test_flow.js) | 57 | Integration test script |

### Frontend Files

| File | Lines | Purpose |
|------|-------|---------|
| [frontend/pages/index.js](frontend/pages/index.js) | 12 | Homepage |
| [frontend/pages/apply.js](frontend/pages/apply.js) | 15 | Application page |
| [frontend/components/ApplicationForm.jsx](frontend/components/ApplicationForm.jsx) | 100 | Form component |
| [frontend/services/submitApplication.js](frontend/services/submitApplication.js) | 20 | Webhook submission |

### Configuration Files

| File | Purpose |
|------|---------|
| [backend/package.json](backend/package.json) | Node.js dependencies |
| [frontend/package.json](frontend/package.json) | React/Next.js dependencies |
| [README.md](README.md) | Project overview |
| [TECHNICAL_DOCUMENTATION.md](TECHNICAL_DOCUMENTATION.md) | Detailed system documentation |

---

## Data Flow

### Complete Interview Lifecycle

```
1. CANDIDATE APPLICATION (Frontend → n8n)
   └─ Candidate fills form on frontend
   └─ submitApplication() posts to n8n webhook

2. QUESTION GENERATION (n8n → LLM)
   └─ n8n receives application
   └─ LLM generates 3-5 questions based on job_role

3. INTERVIEW SCHEDULING (n8n → Backend)
   └─ POST /api/schedule-interview
   └─ Backend creates interview record
   └─ Backend initiates Twilio call

4. VOICE INTERACTION (Twilio ↔ Backend Loop)
   └─ Twilio POST /api/voice/:id (Start)
     ├─ Backend generates TTS audio for Q1
     └─ Twilio plays audio and records answer
   └─ Twilio POST /api/record/:id (Answer)
     ├─ Backend transcribes audio
     ├─ Backend checks for silence (<2s retry)
     └─ Backend advances to Q2
   └─ Loop repeats for each question

5. INTERVIEW COMPLETION (Backend → LLM)
   └─ All questions answered
   └─ Backend compiles full transcript
   └─ Calls OpenAI with SCORING_PROMPT
   └─ Receives score and recommendation

6. RESULTS CALLBACK (Backend → n8n)
   └─ Backend POSTs results to N8N_RESULT_WEBHOOK
   └─ n8n stores/processes results
   └─ (Optional) Notification to candidate
```

### Data Structures in Transit

**Candidate Application** (Frontend → n8n):
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "job_role": "React Developer"
}
```

**Schedule Interview** (n8n → Backend):
```json
{
  "candidate_name": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "job_role": "React Developer",
  "questions": [
    "What is the Virtual DOM?",
    "Explain React Hooks.",
    "How do you handle state management?"
  ]
}
```

**Interview Results** (Backend → n8n):
```json
{
  "interview_id": "uuid",
  "candidate_name": "John Doe",
  "email": "john@example.com",
  "job_role": "React Developer",
  "score": 82,
  "technical_score": 85,
  "communication_score": 78,
  "confidence_score": 81,
  "recommendation": "pass",
  "strengths": ["Strong React knowledge", "Clear explanations"],
  "weaknesses": ["Could improve on advanced patterns"],
  "summary": "Solid candidate with good foundational knowledge...",
  "transcript": "Q1: ...\nA: ...\nQ2: ..."
}
```

---

## Dependencies

### Backend ([backend/package.json](backend/package.json))

| Package | Version | Purpose |
|---------|---------|---------|
| `express` | ^4.18.0 | Web framework |
| `twilio` | ^4.0.0 | Phone call API |
| `axios` | ^1.6.0 | HTTP client |
| `dotenv` | ^16.0.0 | Environment variables |
| `cors` | ^2.8.5 | Cross-origin resource sharing |
| `uuid` | ^9.0.0 | Unique ID generation |
| `nodemon` | ^3.0.0 | Development server auto-reload |

### Frontend ([frontend/package.json](frontend/package.json))

| Package | Version | Purpose |
|---------|---------|---------|
| `next` | 14.1.0 | React framework |
| `react` | ^18.2.0 | UI library |
| `react-dom` | ^18.2.0 | DOM rendering |
| `axios` | ^1.6.0 | HTTP client |

---

## Environment Configuration

### Required Environment Variables

#### Backend (`.env` or `.env.local`)

```bash
# Server Configuration
PORT=5000
SERVER_URL=http://localhost:5000          # Public URL for webhooks

# Twilio Configuration
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1234567890           # Your Twilio phone number

# ElevenLabs Configuration
ELEVENLABS_API_KEY=your_api_key
ELEVENLABS_VOICE_ID=your_voice_id          # Voice ID for TTS

# OpenAI Configuration
OPENAI_API_KEY=your_api_key
LLM_MODEL=gpt-4                            # Optional, default: gpt-4

# n8n Configuration
N8N_RESULT_WEBHOOK=https://n8n.example.com/webhook/interview-result

# Development
MOCK_MODE=false                             # Set true for testing without real APIs
```

#### Frontend (`.env.local` or `.env`)

```bash
# n8n Webhook URL (must be NEXT_PUBLIC for client-side access)
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://n8n.example.com/webhook/candidate-application
```

### Environment Validation

The backend ([backend/src/config.js](backend/src/config.js)) validates all required variables on startup and exits if any are missing.

---

## Setup & Execution

### Backend Setup

```bash
cd backend
npm install
# Create .env file with required variables
npm run dev          # Development with auto-reload
npm start            # Production
```

### Frontend Setup

```bash
cd frontend
npm install
# Create .env.local file with NEXT_PUBLIC_N8N_WEBHOOK_URL
npm run dev          # Development
npm run build        # Production build
```

### Testing

```bash
cd backend
# Ensure MOCK_MODE=true in .env
npm run dev
# In another terminal:
node test_flow.js    # Runs integration test
```

---

## Key Design Patterns

### 1. **In-Memory Data Store**
Uses Map data structure for simplicity. In production, replace with database (PostgreSQL, MongoDB).

### 2. **Async Processing**
Recording processing and scoring happen asynchronously while Twilio receives immediate TwiML responses.

### 3. **Audio Caching**
Generated TTS audio cached to disk to avoid regenerating identical questions.

### 4. **Retry Logic**
Built-in silence detection (<2s recordings) with automatic replay.

### 5. **Mock Mode**
All external API calls can be mocked via `MOCK_MODE=true` for testing.

### 6. **TwiML Redirect**
Uses `<Redirect>` in TwiML to loop back through `/api/voice/:id` for each question.

---

## Common Tasks

### Add a New Question Type
1. Modify question generation in n8n workflow
2. Questions are stored in interview.questions array
3. Backend automatically handles playback and recording

### Change Scoring Criteria
1. Update `SCORING_PROMPT` in [backend/src/utils/prompts.js](backend/src/utils/prompts.js)
2. Modify weights: Technical (60%), Communication (20%), Confidence (20%)
3. Adjust JSON response format as needed

### Switch to Different LLM
1. Update `config.llm.model` in [backend/src/config.js](backend/src/config.js)
2. Modify API call in [backend/src/services/scoring.service.js](backend/src/services/scoring.service.js)

### Change Voice/Language
1. Update `ELEVENLABS_VOICE_ID` environment variable
2. Optionally create new voice in ElevenLabs dashboard

### Debug Interview Flow
1. Enable `MOCK_MODE=true` to skip real API calls
2. Check backend logs for question flow progression
3. Use `test_flow.js` to simulate complete interview

---

## Notes

- **Interview ID**: UUID generated at creation time, used throughout the flow
- **Silence Detection**: 5-second timeout in Twilio + 2-second minimum answer length
- **Cache**: Audio files stored in `backend/audio/` with naming pattern `{filenameKey}.mp3`
- **Status Values**: scheduled → calling → in-progress → completing → completed
- **Score Range**: 0-100 with sub-scores for technical, communication, and confidence

---

**Last Updated**: February 3, 2026  
**Version**: 1.0  
**Maintainer**: Development Team
