const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

async function runTest() {
    console.log('🚀 Starting System Test (Mock Mode)...');

    try {
        // 1. Schedule Interview
        console.log('\n--- 1. Scheduling Interview ---');
        const scheduleRes = await axios.post(`${BASE_URL}/schedule-interview`, {
            candidate_name: "Test User",
            email: "test@example.com",
            phone: "+1234567890",
            job_role: "Developer",
            questions: ["What is React?", "Explain Closures."]
        });

        const { interviewId } = scheduleRes.data;
        console.log(`✅ Interview Scheduled! ID: ${interviewId}`);

        // 2. Start Call (Voice Webhook)
        console.log('\n--- 2. Simulating Twilio Voice Webhook (Start) ---');
        await axios.post(`${BASE_URL}/voice/${interviewId}`);
        console.log('✅ Voice Webhook executed (Welcome/First Question)');

        // 3. Answer Question 1
        console.log('\n--- 3. Simulating Answer 1 ---');
        await axios.post(`${BASE_URL}/record/${interviewId}`, {
            RecordingUrl: 'http://example.com/mock_audio_q1.mp3',
            RecordingDuration: '10'
        });
        console.log('✅ Answer 1 Recorded');

        // 4. Answer Question 2
        console.log('\n--- 4. Simulating Answer 2 ---');
        await axios.post(`${BASE_URL}/record/${interviewId}`, {
            RecordingUrl: 'http://example.com/mock_audio_q2.mp3',
            RecordingDuration: '15'
        });
        console.log('✅ Answer 2 Recorded');

        // 5. Completion (Voice - Goodbye)
        // Logic: After last answer, /record redirects to /voice, which plays goodbye.
        // We simulate that next /voice hit if needed, or rely on internal logic trigger.
        // Actually, /record triggers processRecording which triggers handleInterviewCompletion if complete.
        // The /record endpoint returns TwiML redirect to /voice.
        // We just need to wait for async processing (Scoring/N8N) to finish in the backend logs.
        console.log('✅ Flow Completed. Check Backend Console for "Results sent to n8n".');

    } catch (error) {
        console.error('❌ Test Failed:', error.response?.data || error.message);
    }
}

runTest();
