# Codebase Index

## Project Root
- [README.md](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/README.md)
- [TECHNICAL_DOCUMENTATION.md](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/TECHNICAL_DOCUMENTATION.md)

## Backend (`/backend`)
Core Node.js/Express server for the AI Interviewer.

### Source (`/backend/src`)
- [server.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/server.js): Entry point of the backend application.
- [config.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/config.js): Configuration and environment variable management.

#### Services (`/backend/src/services`)
- [call.service.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/services/call.service.js): Twilio integration for outbound calls.
- [elevenlabs.service.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/services/elevenlabs.service.js): Text-to-Speech and Speech-to-Text integration.
- [scoring.service.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/services/scoring.service.js): LLM-based interview scoring (Claude).
- [scheduler.service.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/services/scheduler.service.js): Interview scheduling logic.

#### Routes (`/backend/src/routes`)
- [interview.routes.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/routes/interview.routes.js): API endpoints for interview management.

#### Models (`/backend/src/models`)
- [interview.model.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/models/interview.model.js): Database models/schemas (likely in-memory or mock for now).

#### Utils (`/backend/src/utils`)
- [prompts.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/src/utils/prompts.js): System prompts for the LLM.

### Other
- [test_flow.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/backend/test_flow.js): Script for testing the interview flow.

## Frontend (`/frontend`)
React/Next.js frontend application.

### Pages (`/frontend/pages`)
- [index.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/frontend/pages/index.js): Landing page.
- [apply.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/frontend/pages/apply.js): Candidate application page.

### Components (`/frontend/components`)
- [ApplicationForm.jsx](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/frontend/components/ApplicationForm.jsx): Form component for candidate details.

### Services (`/frontend/services`)
- [submitApplication.js](file:///c:/Users/Ashish%20Singh/Desktop/Backend_n8n/frontend/services/submitApplication.js): API service to submit applications to the backend/n8n.
