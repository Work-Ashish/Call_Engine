const callService = require('./call.service');
const Interview = require('../models/interview.model');

/**
 * Schedules an interview and triggers the initial call.
 * 
 * @param {Object} candidateData - { name, email, phone, job_role, questions }
 * @returns {Promise<Object>} - Scheduled interview object
 */
async function scheduleInterview(candidateData) {
    // 1. Create Interview Record
    const interview = Interview.create({
        name: candidateData.name,
        email: candidateData.email,
        phone: candidateData.phone,
        job_role: candidateData.job_role,
        questions: candidateData.questions
    });

    console.log(`Interview scheduled for ${candidateData.name} (${interview.interview_id})`);

    // 2. Trigger Call (with potential delay if needed)
    // For now, immediate trigger as per "Short Waiting Period" usually handled by sleep or cron,
    // but let's assume the API call implies "ready to start".

    try {
        // Initiate the call via Twilio
        await callService.initiateCall(interview.phone, interview.interview_id);

        // Update status
        Interview.update(interview.interview_id, { status: 'calling' });
    } catch (error) {
        console.error(`Failed to initiate call for interview ${interview.interview_id}:`, error);
        Interview.update(interview.interview_id, { status: 'failed_initiation' });
        // In a real system, we might retry or queue this.
    }

    return interview;
}

module.exports = {
    scheduleInterview
};
