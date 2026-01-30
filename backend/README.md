# AI Interview Automation Backend

A Node.js backend integration for an AI-powered interview system using Twilio Voice, ElevenLabs (TTS/STT), OpenAI (Scoring), and n8n (Orchestration/Reporting).

## Features
- 📞 **Automated Phone Interviews**: Initiates calls via Twilio.
- 🗣️ **Realistic Voice**: Uses ElevenLabs for high-quality Text-to-Speech.
- 📝 **Transcription**: Converts candidate answers to text using ElevenLabs Speech-to-Text.
- 🧠 **AI Scoring**: Evaluates candidates on Technical skills, Communication, and Confidence using GPT-4.
- 🔗 **n8n Integration**: Webhook callbacks for seamless workflow integration.

## Prerequisites
- Node.js (v16+)
- Twilio Account (SID, Auth Token, Phone Number)
- ElevenLabs Account (API Key, Voice ID)
- OpenAI API Key (for Scoring)
- Public URL for Webhooks (e.g., via `ngrok` for local development)

## Setup

1. **Install Dependencies**
   ```bash
   cd backend
   npm install
   ```

2. **Environment Configuration**
   Copy `.env` (or `.env.example`) and fill in your credentials:
   ```bash
   cp .env.example .env
   ```
   **Critical:** Set `SERVER_URL` to your public webhook URL (e.g., `https://<your-ngrok-id>.ngrok-free.app`).

3. **Run the Server**
   ```bash
   npm start
   # or for development
   npm run dev
   ```

## API Endpoints

### Schedule Interview
**POST** `/api/schedule-interview`
Triggers the interview process.
```json
{
  "name": "Jane Doe",
  "phone": "+1234567890",
  "email": "jane@example.com",
  "job_role": "Backend Engineer",
  "questions": [
    "Tell me about a challenging bug you fixed.",
    "Explain standard REST principles."
  ]
}
```

### Webhooks (Internal Use / Twilio)
- **POST** `/api/voice/:interviewId`: Twilio Voice webhook (TwiML generator).
- **POST** `/api/record/:interviewId`: Receives recording callbacks.

## Development with Ngrok
To expose your local server to Twilio:
1. Install ngrok.
2. Run `ngrok http 3000`.
3. Copy the https URL to `SERVER_URL` in `.env`.
4. Ensure Twilio is configured to point request errors to your server logs if possible (via console).

## Architecture
- **Server**: Express.js
- **Database**: In-memory (mock) store in `src/db.js`.
- **Services**: Modular services for Twilio, ElevenLabs, Scoring.
