const express = require('express');
const router = express.Router();
const twilio = require('twilio');
const { v4: uuidv4 } = require('uuid');
const axios = require('axios');

const Interview = require('../models/interview.model'); // Previously db.js
const config = require('../config');
const callService = require('../services/call.service');
const elevenLabsService = require('../services/elevenlabs.service');
const scoringService = require('../services/scoring.service');
const schedulerService = require('../services/scheduler.service');

// Initialize Twilio Client for TwiML validation if needed, or just utility
const VoiceResponse = twilio.twiml.VoiceResponse;

// 1. Schedule Interview
router.post('/schedule-interview', async (req, res) => {
    try {
        // n8n sends: candidate_name, email, phone, job_role, questions
        const { candidate_name, name, email, phone, job_role, questions } = req.body;

        // Support both 'candidate_name' (n8n standard) and 'name'
        const finalName = candidate_name || name;

        console.log('DEBUG: Received /schedule-interview body:', JSON.stringify(req.body, null, 2));

        if (!finalName) return res.status(400).json({ error: 'Missing field: candidate_name' });
        if (!email) return res.status(400).json({ error: 'Missing field: email' });
        if (!phone) return res.status(400).json({ error: 'Missing field: phone' });
        if (!questions) return res.status(400).json({ error: 'Missing field: questions' });
        if (!Array.isArray(questions)) return res.status(400).json({ error: `Invalid field: questions must be an array, received ${typeof questions}` });

        // Use Scheduler Service for logic
        const interview = await schedulerService.scheduleInterview({
            name: finalName,
            email,
            phone,
            job_role,
            questions
        });

        res.json({
            status: 'scheduled',
            interviewId: interview.interview_id
        });
    } catch (error) {
        console.error('Error scheduling interview:', error);
        res.status(500).json({ error: 'Failed to schedule interview' });
    }
});

// 2. Voice Webhook - Decides what to play (Question or Goodbye)
// Twilio calls this when the call connects, or when redirected.
router.post('/voice/:interviewId', async (req, res) => {
    const { interviewId } = req.params;
    const interview = Interview.findById(interviewId);

    const response = new VoiceResponse();

    if (!interview) {
        response.say("Error. Interview not found.");
        response.hangup();
        res.type('text/xml');
        return res.send(response.toString());
    }

    const currentIndex = interview.currentQuestionIndex || 0;
    const retryCount = interview.retryCount || 0;

    // Check if we have questions left
    if (currentIndex < interview.questions.length) {

        // Create a sequence of audio to play
        // If retrying, play a "Sorry" message first
        if (retryCount > 0) {
            // We can use a generic "Sorry I didn't catch that" audio
            const retryUrl = `${config.serverUrl}/api/audio/retry_prompt`;
            response.play(retryUrl);
        }

        // Play the question
        const audioUrl = `${config.serverUrl}/api/audio/${interviewId}/question/${currentIndex}`;
        response.play(audioUrl);

        // Record config
        response.record({
            action: `${config.serverUrl}/api/record/${interviewId}`,
            method: 'POST',
            maxLength: 60,
            timeout: 5, // Silence detection: Stop recording after 5s of silence
            playBeep: true,
            transcribe: false
        });
    } else {
        // End Interview
        const goodbyeUrl = `${config.serverUrl}/api/audio/goodbye`;
        response.play(goodbyeUrl);
        response.hangup();

        if (interview.status !== 'completed') {
            Interview.update(interviewId, { status: 'ending' });
        }
    }

    res.type('text/xml');
    res.send(response.toString());
});

// 3. Recording Webhook - Receives the audio, saves it, triggers next step
router.post('/record/:interviewId', async (req, res) => {
    const { interviewId } = req.params;
    const { RecordingUrl, RecordingDuration } = req.body;
    const interview = Interview.findById(interviewId);

    const response = new VoiceResponse();

    if (!interview) {
        response.hangup();
        res.type('text/xml');
        return res.send(response.toString());
    }

    const duration = parseInt(RecordingDuration, 10);
    const currentIndex = interview.currentQuestionIndex || 0;
    const retryCount = interview.retryCount || 0;

    // Logic: Retry once if silence (< 2 seconds) detected
    if (duration < 2 && retryCount < 1) {
        console.log(`Silence detected for ${interviewId} (Q${currentIndex}). Retrying...`);

        // Increment retry count, DO NOT advance question index
        Interview.update(interviewId, { retryCount: retryCount + 1 });

        // Redirect back to voice to replay question
        response.redirect({ method: 'POST' }, `${config.serverUrl}/api/voice/${interviewId}`);
    } else {
        // Proceed: Valid answer or max retries reached
        const currentQ = interview.questions[currentIndex];

        // Async processing
        processRecording(interviewId, currentQ, RecordingUrl, currentIndex);

        // Advance index and reset retry count for next question
        Interview.update(interviewId, {
            currentQuestionIndex: currentIndex + 1,
            retryCount: 0
        });

        // Redirect to ask next question
        response.redirect({ method: 'POST' }, `${config.serverUrl}/api/voice/${interviewId}`);
    }

    res.type('text/xml');
    res.send(response.toString());
});

// 4. Audio Streaming Endpoint (TTS)
router.post('/audio/:interviewId/question/:index', async (req, res) => {
    handleAudioRequest(req, res);
});
router.get('/audio/:interviewId/question/:index', handleAudioRequest);

async function handleAudioRequest(req, res) {
    const { interviewId, index } = req.params;
    const interview = Interview.findById(interviewId);

    if (!interview || !interview.questions[index]) {
        return res.status(404).send('Not found');
    }

    const text = interview.questions[index];

    try {
        // Use caching service (assuming updated standard)
        const audioBuffer = await elevenLabsService.textToSpeech(text, `question_${interviewId}_${index}`);
        res.set('Content-Type', 'audio/mpeg');
        res.send(audioBuffer);
    } catch (error) {
        console.error('TTS Error:', error);
        res.status(500).send('Error generating audio');
    }
}

// 5. Retry Prompt Audio
router.all('/audio/retry_prompt', async (req, res) => {
    const text = "I'm sorry, I didn't catch that. Could you please repeat your answer?";
    try {
        const audioBuffer = await elevenLabsService.textToSpeech(text, 'retry_prompt_generic');
        res.set('Content-Type', 'audio/mpeg');
        res.send(audioBuffer);
    } catch (error) {
        console.error('Retry TTS Error:', error);
        res.status(500).send('Error');
    }
});

// 6. Goodbye Audio
router.all('/audio/goodbye', async (req, res) => {
    const text = "Thank you for completing the interview. We will review your responses and get back to you shortly. Goodbye.";
    try {
        const audioBuffer = await elevenLabsService.textToSpeech(text, 'goodbye_generic');
        res.set('Content-Type', 'audio/mpeg');
        res.send(audioBuffer);
    } catch (error) {
        console.error('Goodbye TTS Error:', error);
        res.status(500).send('Error');
    }
});


// --- Helpers ---

// Background: Process Recording
async function processRecording(interviewId, question, recordingUrl, index) {
    try {
        console.log(`Processing recording for ${interviewId} (Q${index})...`);
        // 1. Transcribe
        const transcript = await elevenLabsService.speechToText(recordingUrl);

        console.log(`Transcript for ${interviewId}: "${transcript}"`);

        // 2. Save result
        const updatedInterview = Interview.addAnswer(interviewId, {
            index,
            question,
            audioUrl: recordingUrl,
            transcript
        });

        if (updatedInterview && updatedInterview.answers.length === updatedInterview.questions.length) {
            // All questions answered
            console.log('All questions answered. Triggering completion logic.');
            await handleInterviewCompletion(interviewId);
        }

    } catch (error) {
        console.error(`Error processing recording for ${interviewId}:`, error);
        // process failure? Save placeholder
        Interview.addAnswer(interviewId, {
            index,
            question,
            audioUrl: recordingUrl,
            transcript: "[Transcription Failed]"
        });
    }
}

// Background: Handle Completion & Scoring
async function handleInterviewCompletion(interviewId) {
    console.log(`Interview ${interviewId} completed logic starting...`);

    const interview = Interview.findById(interviewId);
    if (!interview) return;

    // Scoring
    Interview.update(interviewId, { status: 'scoring' });
    const result = await scoringService.scoreInterview(interview);

    // Save score
    Interview.update(interviewId, {
        status: 'completed',
        score: result.score,
        recommendation: result.recommendation,
        scoreResult: result // Store full details if needed
    });

    console.log(`Scoring complete for ${interviewId}. Result:`, JSON.stringify(result));

    // Send to n8n
    if (config.n8n.webhookUrl) {
        try {
            // Format transcript as a single string for n8n readability
            const transcriptString = interview.answers.map((a, i) =>
                `Q${i + 1}: ${a.question}\nA: ${a.transcript}`
            ).join('\n\n');

            await axios.post(config.n8n.webhookUrl, {
                interview_id: interview.interview_id,
                candidate_name: interview.candidate_name,
                email: interview.email,
                score: result.score,
                recommendation: result.recommendation, // pass | reject | review
                transcript: transcriptString,
                // Optional: Include full details in a sub-object if n8n needs to parse deeply, 
                // but keeping top-level strict as requested.
                details: {
                    strengths: result.strengths,
                    weaknesses: result.weaknesses
                }
            });
            console.log(`Results sent to n8n for ${interviewId}`);
        } catch (error) {
            console.error('Error sending to n8n:', error.message);
        }
    }
}

module.exports = router;
