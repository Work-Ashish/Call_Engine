const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const config = require('../config');
const { v4: uuidv4 } = require('uuid');

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1';
const AUDIO_CACHE_DIR = path.join(__dirname, '../../audio');

// Ensure cache directory exists
if (!fs.existsSync(AUDIO_CACHE_DIR)) {
    fs.mkdirSync(AUDIO_CACHE_DIR, { recursive: true });
}

/**
 * Converts text to speech using ElevenLabs API.
 * Returns the audio buffer.
 * 
 * @param {string} text - The text to convert to speech
 * @param {string} [filename] - Optional filename for caching (without extension)
 * @returns {Promise<Buffer>} - Audio buffer (mp3)
 */
async function textToSpeech(text, filenameKey) {
    if (process.env.MOCK_MODE === 'true') {
        console.log(`[MOCK MODE] Generating TTS for: "${text.substring(0, 20)}..."`);
        return Buffer.from("mock_audio_data");
    }

    try {
        // Check cache
        if (filenameKey) {
            const filePath = path.join(AUDIO_CACHE_DIR, `${filenameKey}.mp3`);
            if (fs.existsSync(filePath)) {
                console.log(`Serving cached audio: ${filenameKey}`);
                return fs.readFileSync(filePath);
            }
        }

        const response = await axios({
            method: 'post',
            url: `${ELEVENLABS_API_URL}/text-to-speech/${config.elevenLabs.voiceId}`,
            headers: {
                'xi-api-key': config.elevenLabs.apiKey,
                'Content-Type': 'application/json',
            },
            data: {
                text,
                model_id: 'eleven_monolingual_v1', // Or 'eleven_turbo_v2' for low latency
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.5,
                }
            },
            responseType: 'arraybuffer'
        });

        const buffer = response.data;

        // Save to cache
        if (filenameKey) {
            const filePath = path.join(AUDIO_CACHE_DIR, `${filenameKey}.mp3`);
            fs.writeFileSync(filePath, buffer);
        }

        return buffer;
    } catch (error) {
        console.error('Error generating speech:', error.response?.data || error.message);
        throw new Error('Failed to generate speech');
    }
}

/**
 * Transcribes audio from a URL using ElevenLabs (Scribe) or comparable service.
 * Note: If Scribe is not fully public or robust for this use case, OpenAI Whisper is a common fallback.
 * This implementation assumes an ElevenLabs Scribe endpoint or similar capability exists as requested.
 * 
 * @param {string} audioUrl - URL specific to the Twilio recording
 * @returns {Promise<string>} - Transcribed text
 */
async function speechToText(audioUrl) {
    try {
        // 1. Download the audio file from Twilio (or provided URL)
        const audioResponse = await axios.get(audioUrl, { responseType: 'stream' });

        // 2. Prepare FormData for upload
        const form = new FormData();
        form.append('file', audioResponse.data, {
            filename: `recording-${uuidv4()}.wav`, // Twilio usually returns wav or mp3
            contentType: audioResponse.headers['content-type'] || 'audio/wav',
        });
        form.append('model_id', 'scribe_v1'); // Assumed model ID for Scribe

        // 3. Send to ElevenLabs Speech to Text API
        // If the endpoint differs, update here. Using standard pattern.
        const response = await axios.post(`${ELEVENLABS_API_URL}/speech-to-text`, form, {
            headers: {
                ...form.getHeaders(),
                'xi-api-key': config.elevenLabs.apiKey,
            },
        });

        return response.data.text;
    } catch (error) {
        console.error('Error transcribing audio with ElevenLabs:', error.response?.data || error.message);
        // Fallback or re-throw
        throw new Error('Transcription failed');
    }
}

module.exports = {
    textToSpeech,
    speechToText
};
