# AI Interview Automation Project Structure

This project follows a clean separation of concerns:

## 1. Frontend (`frontend/`)
- **React/Next.js**: User interface for candidates.
- **Components**: `ApplicationForm.jsx` captures candidate data.
- **Services**: Submits data to n8n webhook (silently triggered).

## 2. Backend (`backend/`)
- **API Engine**: Node.js/Express.
- **Models (`src/models/`)**: `interview.model.js` manages state (in-memory/mock DB).
- **Services (`src/services/`)**:
  - `scheduler.service.js`: Orchestrates the start of the interview.
  - `call.service.js`: Handles Twilio interactions.
  - `elevenlabs.service.js`: Manages TTS (with caching to `audio/`) and STT.
  - `scoring.service.js`: Evaluates transcripts via LLM.
- **Routes (`src/routes/`)**:
  - `/schedule-interview`: Called by n8n.
  - `/voice/:id`: Twilio webhook for call logic.

## 3. Data Flow
1. **Candidate** submits form on Frontend.
2. **Frontend** sends JSON to n8n Webhook.
3. **n8n** generates questions (LLM) and calls Backend `/api/schedule-interview`.
4. **Backend** creates record and initiates Call via Twilio.
5. **Interview** happens (Voice <-> Audio Cache <-> Transcription).
6. **Completion**: Backend scores interview and posts results back to n8n.

## Documentation
For a deep dive into the system flow, API contracts, and architecture diagrams, please read:
👉 **[TECHNICAL_DOCUMENTATION.md](./TECHNICAL_DOCUMENTATION.md)**

## Start Guide
### Backend
```bash
cd backend
npm install
npm run dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```
