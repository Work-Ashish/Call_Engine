import axios from 'axios';

/**
 * Submits the candidate application data to the n8n webhook.
 * 
 * @param {Object} formData - { name, email, phone, job_role }
 * @returns {Promise<Object>} - Response from the webhook
 */
export async function submitApplication(formData) {
    const webhookUrl = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL;

    if (!webhookUrl) {
        throw new Error('N8N Webhook URL not configured in Frontend (.env.local)');
    }

    try {
        const response = await axios.post(webhookUrl, formData);
        return response.data;
    } catch (error) {
        console.error('Error submitting application:', error);
        throw error;
    }
}
