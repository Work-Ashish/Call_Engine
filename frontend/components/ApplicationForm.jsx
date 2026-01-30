import { useState } from 'react';
import { submitApplication } from '../services/submitApplication';

export default function ApplicationForm() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        job_role: ''
    });
    const [status, setStatus] = useState('idle'); // idle | submitting | success | error

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStatus('submitting');
        try {
            await submitApplication(formData);
            setStatus('success');
        } catch (error) {
            // Error is logged in service
            setStatus('error'); // Set status to error, the message will be displayed below
            if (error.message.includes('N8N Webhook URL')) {
                alert(error.message);
            }
        }
    };

    if (status === 'success') {
        return (
            <div className="p-6 text-center">
                <h2 className="text-2xl font-bold text-green-600">Thanks!</h2>
                <p>You’ll receive a call shortly.</p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="max-w-md mx-auto p-6 bg-white shadow-md rounded-lg">
            <h2 className="text-xl font-bold mb-4">Apply Now</h2>

            <div className="mb-4">
                <label className="block text-gray-700">Name</label>
                <input
                    type="text" name="name" required
                    value={formData.name} onChange={handleChange}
                    className="w-full p-2 border rounded"
                />
            </div>

            <div className="mb-4">
                <label className="block text-gray-700">Email</label>
                <input
                    type="email" name="email" required
                    value={formData.email} onChange={handleChange}
                    className="w-full p-2 border rounded"
                />
            </div>

            <div className="mb-4">
                <label className="block text-gray-700">Phone</label>
                <input
                    type="tel" name="phone" required placeholder="+1234567890"
                    value={formData.phone} onChange={handleChange}
                    className="w-full p-2 border rounded"
                />
            </div>

            <div className="mb-4">
                <label className="block text-gray-700">Job Role</label>
                <input
                    type="text" name="job_role" required
                    value={formData.job_role} onChange={handleChange}
                    className="w-full p-2 border rounded"
                />
            </div>

            <button
                type="submit"
                disabled={status === 'submitting'}
                className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
                {status === 'submitting' ? 'Submitting...' : 'Submit'}
            </button>

            {status === 'error' && <p className="text-red-500 mt-2">Error submitting application.</p>}
        </form>
    );
}
