const { v4: uuidv4 } = require('uuid');

// In-memory store (Simulating a database)
const interviews = new Map();

/**
 * Creates a new interview session.
 * 
 * @param {Object} data - Candidate and Job data
 * @returns {Object} - New interview object
 */
function create(data) {
    const id = uuidv4();
    const interview = {
        interview_id: id,
        candidate_name: data.candidate_name || data.name,
        email: data.email,
        phone: data.phone,
        job_role: data.job_role,
        questions: data.questions || [],
        answers: [], // Stores recordings and transcripts
        transcript: "", // Combined full transcript
        score: null,
        recommendation: null,
        status: 'scheduled',
        currentQuestionIndex: 0,
        retryCount: 0,
        timestamps: {
            created_at: new Date(),
            updated_at: new Date()
        }
    };
    interviews.set(id, interview);
    return interview;
}

/**
 * Retrieves an interview by ID.
 * 
 * @param {string} id - Interview ID
 * @returns {Object|null}
 */
function findById(id) {
    return interviews.get(id) || null;
}

/**
 * Updates an interview record.
 * 
 * @param {string} id - Interview ID
 * @param {Object} updates - Fields to update
 * @returns {Object|null}
 */
function update(id, updates) {
    const interview = interviews.get(id);
    if (!interview) return null;

    const updated = {
        ...interview,
        ...updates,
        timestamps: {
            ...interview.timestamps,
            updated_at: new Date()
        }
    };
    interviews.set(id, updated);
    return updated;
}

/**
 * Appends a candidate answer to the interview.
 * 
 * @param {string} id - Interview ID
 * @param {Object} answerData - { question, audioUrl, transcript, index }
 */
function addAnswer(id, { question, audioUrl, transcript, index }) {
    const interview = interviews.get(id);
    if (!interview) return null;

    interview.answers.push({
        index,
        question,
        audioUrl,
        transcript,
        timestamp: new Date()
    });

    // Update main transcript string immediately or later?
    // Let's keep answers array as source of truth.

    interviews.set(id, interview);
    return interview;
}

module.exports = {
    create,
    findById,
    update,
    addAnswer
};
