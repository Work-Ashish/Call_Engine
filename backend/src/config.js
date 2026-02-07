const dotenv = require('dotenv');

dotenv.config();

const requiredEnv = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_PHONE_NUMBER',
  'ELEVENLABS_API_KEY',
  'ELEVENLABS_VOICE_ID',
  'ANTHROPIC_API_KEY',
  'N8N_RESULT_WEBHOOK'
];

// Check for missing environment variables
const missing = requiredEnv.filter(key => !process.env[key]);
if (missing.length > 0) {
  console.error(`ERROR: Missing required environment variables: ${missing.join(', ')}`);
  process.exit(1);
}

module.exports = {
  port: process.env.PORT || 5000,
  serverUrl: process.env.SERVER_URL || 'http://localhost:5000', // For webhook callbacks
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER
  },
  elevenLabs: {
    apiKey: process.env.ELEVENLABS_API_KEY,
    voiceId: process.env.ELEVENLABS_VOICE_ID
  },
  llm: {
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: process.env.LLM_MODEL || 'claude-3-opus-20240229'
  },
  n8n: {
    webhookUrl: process.env.N8N_RESULT_WEBHOOK
  }
};
