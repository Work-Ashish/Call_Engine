const twilio = require('twilio');
const config = require('../config');

let clientInstance = null;

function getClient() {
    if (clientInstance) return clientInstance;

    // Check keys before initializing to avoid crash loop if not set
    if (!config.twilio.accountSid || !config.twilio.authToken || config.twilio.accountSid === 'your_twilio_account_sid') {
        throw new Error('Twilio Credentials not configured in .env');
    }

    clientInstance = twilio(config.twilio.accountSid, config.twilio.authToken);
    return clientInstance;
}

/**
 * Initiates an outbound call to the candidate.
 * 
 * @param {string} to - Candidate phone number (E.164 format)
 * @param {string} interviewId - Unique ID for the interview session
 * @returns {Promise<string>} - The Call SID
 */
async function initiateCall(to, interviewId) {
    try {
        if (process.env.MOCK_MODE === 'true') {
            console.log(`[MOCK MODE] Simulating outbound call to ${to} for interview ${interviewId}`);
            return 'MOCK_CALL_SID_123';
        }

        const client = getClient();
        const call = await client.calls.create({
            url: `${config.serverUrl}/api/voice/${interviewId}`,
            to: to,
            from: config.twilio.phoneNumber,
            statusCallback: `${config.serverUrl}/api/status/${interviewId}`,
            statusCallbackEvent: ['completed', 'failed', 'busy', 'no-answer'],
        });

        console.log(`Call initiated to ${to}. SID: ${call.sid}`);
        return call.sid;
    } catch (error) {
        console.error('Error initiating call:', error);
        throw error;
    }
}

/**
 * Generates TwiML for playing a question and recording the answer.
 * 
 * @param {string} questionText - The question to ask
 * @param {string} interviewId - The interview ID for callback URL
 * @returns {string} - XML string (TwiML)
 */
function generateQuestionTwiML(questionText, interviewId) {
    const response = new twilio.twiml.VoiceResponse();

    // Use <Say> for simple TTS or <Play> for high-quality audio if generating separately.
    // Requirement: "Convert question -> speech using ElevenLabs TTS"
    // So we should <Play> the audio URL.
    // Since we need to play dynamic content, we'll expose an endpoint to serve the audio
    // or use Twilio <Stream>. 
    // Simpler approach: TwiML <Play> URL to our backend which streams the audio.

    // Endpoint to serve audio: GET /api/audio/tts?text=... (might hit URL length limits) or POST.
    // Creating a dedicated endpoint to serve the audio for a specific question index is better.

    // Actually, we can just use <Say> for simplicity if high fidelity isn't strict, 
    // BUT the requirement is explicitly "Uses ElevenLabs for TTS".
    // So we MUST use <Play>.

    // We'll rely on a route: GET /api/audio/:interviewId/question
    // This route will call ElevenLabs and stream the audio.

    const audioUrl = `${config.serverUrl}/api/audio/${interviewId}/current-question`;

    response.play(audioUrl);

    // Record the answer
    response.record({
        action: `${config.serverUrl}/api/record/${interviewId}`,
        method: 'POST',
        maxLength: 60,
        timeout: 5, // 5 seconds of silence
        playBeep: true,
        transcribe: false // We use ElevenLabs for transcription
    });

    return response.toString();
}

/**
 * Generates TwiML for ending the interview.
 */
function generateEndInterviewTwiML() {
    const response = new twilio.twiml.VoiceResponse();
    const audioUrl = `${config.serverUrl}/api/audio/goodbye`; // Pre-generated or dynamic goodbye
    response.play(audioUrl);
    // Fallback explicit Say in case audio fails or just simpler
    // response.say("Thank you for your time. The interview is now complete. Goodbye.");
    response.hangup();
    return response.toString();
}

module.exports = {
    initiateCall,
    generateQuestionTwiML,
    generateEndInterviewTwiML
};
