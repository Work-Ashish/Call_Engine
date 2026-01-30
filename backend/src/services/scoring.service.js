const axios = require('axios');
const config = require('../config');
const { SCORING_PROMPT } = require('../utils/prompts');

/**
 * Scores the interview using an LLM.
 * 
 * @param {Object} interview - The completed interview object
 * @returns {Promise<Object>} - Evaluation result (JSON)
 */
async function scoreInterview(interview) {
    if (process.env.MOCK_MODE === 'true') {
        console.log(`[MOCK MODE] Scoring interview ${interview.interview_id}`);
        return {
            score: 85,
            recommendation: 'pass',
            strengths: ['Good React knowledge', 'Clear communication'],
            weaknesses: ['None observed']
        };
    }

    try {
        // 1. Construct the transcript string
        // Sort responses by index to ensure correct order
        const sortedResponses = [...interview.responses].sort((a, b) => (a.index || 0) - (b.index || 0));

        const transcriptText = sortedResponses.map((resp, i) =>
            `Q${i + 1}: ${resp.question}\nA: ${resp.transcript || "[No Answer/Audio Problem]"}`
        ).join('\n\n');

        // 2. Prepare the prompt
        const prompt = SCORING_PROMPT
            .replace('{{TRANSCRIPT}}', transcriptText)
            .replace('{{JOB_ROLE}}', interview.job_role || 'General Role');

        // 3. Call LLM (OpenAI)
        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: config.llm.model,
                messages: [
                    { role: 'system', content: "You are a specialized AI interviewer scoring backend." },
                    { role: 'user', content: prompt }
                ],
                temperature: 0.3,
                response_format: { type: "json_object" } // Force JSON
            },
            {
                headers: {
                    'Authorization': `Bearer ${config.llm.apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 30000 // 30s timeout for LLM
            }
        );

        const result = JSON.parse(response.data.choices[0].message.content);
        return result;

    } catch (error) {
        console.error('Scoring failed:', error.response?.data || error.message);
        // Return a fallback/error structure
        return {
            score: 0,
            recommendation: "review",
            error: "Automated scoring failed. Manual review required."
        };
    }
}

module.exports = {
    scoreInterview
};
