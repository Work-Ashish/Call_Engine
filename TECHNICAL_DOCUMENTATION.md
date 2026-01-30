# AI Interview System - Technical Documentation

## 1. System Architecture

The system operates on an event-driven architecture orchestrated by **n8n**, with a Node.js **Backend** handling the real-time voice logic.

```mermaid
sequenceDiagram
    participant C as Candidate
    participant FE as Frontend
    participant N8N as n8n Workflow
    participant BE as Backend API
    participant TW as Twilio
    participant 11L as ElevenLabs
    participant LLM as OpenAI

    Note over C, FE: Phase 1: Application
    C->>FE: Submits Application Form
    FE->>N8N: POST /webhook/candidate-application
    
    Note over N8N, BE: Phase 2: Orchestration
    N8N->>LLM: Generate Interview Questions
    LLM-->>N8N: Returns Questions JSON
    N8N->>BE: POST /api/schedule-interview
    
    Note over BE, TW: Phase 3: The Interview
    BE->>TW: Initiate Call (client.calls.create)
    TW->>C: Phone Rings
    C->>TW: Answers Call
    TW->>BE: POST /api/voice/:id (Webhook)
    BE->>11L: TTS (Text-to-Speech) Question
    11L-->>BE: Audio Stream
    BE-->>TW: Play Audio & Record
    TW->>C: "Tell me about yourself..."
    C->>TW: Speaking...
    
    Note over TW, BE: Phase 4: Processing
    TW->>BE: POST /api/record/:id (Webhook)
    BE->>11L: STT (Speech-to-Text) RecordingUrl
    11L-->>BE: Transcript
    BE->>BE: Save Answer & Check Next Question
    alt Has More Questions
        BE-->>TW: Redirect to /api/voice/:id (Next Q)
    else All Done
        BE-->>TW: Play Goodbye & Hangup
    end

    Note over BE, N8N: Phase 5: Scoring & Result
    BE->>LLM: Score Full Transcript
    LLM-->>BE: Score JSON
    BE->>N8N: POST /webhook/interview-result
```

---

## 2. Life of a Request (Step-by-Step)

### Step 1: Candidate Application
-   **User Action**: Submits form on Next.js Frontend.
-   **Payload**: `{ name, email, phone, job_role }`
-   **Destination**: n8n Webhook (Trigger).

### Step 2: n8n Processing
-   n8n receives the application.
-   It uses an LLM node to generate 3-5 technical questions based on `job_role`.
-   It forwards this data to the Backend.

### Step 3: Scheduling (Backend)
-   **Endpoint**: `POST /api/schedule-interview`
-   **Action**: Creates an in-memory interview record.
-   **Trigger**: Immediately calls Twilio API to dial the candidate's number.

### Step 4: Voice Interaction (The Loop)
1.  **Voice Webhook**: Twilio asks Backend "What do I do?"
2.  **TTS Generation**: Backend checks cache for the current question audio. If missing, calls ElevenLabs.
3.  **Play & Record**: Backend tells Twilio: "Play this audio, then record for max 60s".
4.  **Silence Detection**: If candidate is silent for 5s, recording stops.
5.  **Retry Logic**: If recording is <2s (noise), Backend replays the question properly.

### Step 5: Scoring & Callback
-   Once all questions are answered, the call ends.
-   Backend sends the full transcript to OpenAI (`gpt-4`).
-   Backend POSTs the final result back to n8n.

---

## 3. API Contracts

### A. Schedule Interview (Input)
**Endpoint**: `POST /api/schedule-interview`
**Source**: n8n
```json
{
  "candidate_name": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "job_role": "React Developer",
  "questions": [
    "What is the Virtual DOM?",
    "Explain React Hooks."
  ]
}
```

### B. Interview Result (Output)
**Endpoint**: `POST <N8N_RESULT_WEBHOOK>`
**Source**: Backend -> n8n
```json
{
  "interview_id": "uuid-string-123",
  "candidate_name": "John Doe",
  "email": "john@example.com",
  "score": 85,
  "recommendation": "pass",
  "transcript": "Q1: What is VDOM?\nA: The virtual DOM is...\n\nQ2: Explain Hooks.\nA: Hooks allow you to...",
  "details": {
    "strengths": ["Strong theoretical knowledge"],
    "weaknesses": ["Minor hesitation on complex topics"]
  }
}
```

---

## 4. Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Backend port (Default: 5000) |
| `SERVER_URL` | Public URL of this backend (Must be reachable by Twilio) |
| `TWILIO_ACCOUNT_SID` | Twilio Credentials |
| `TWILIO_AUTH_TOKEN` | Twilio Credentials |
| `TWILIO_PHONE_NUMBER` | Twilio Phone Number (Sender) |
| `ELEVENLABS_API_KEY` | Voice Generation API |
| `ELEVENLABS_VOICE_ID` | Voice Model ID |
| `OPENAI_API_KEY` | Logic/Scoring Engine |
| `N8N_RESULT_WEBHOOK` | Destination URL for final results |
