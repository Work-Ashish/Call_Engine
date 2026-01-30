const express = require('express');
const cors = require('cors');
const config = require('./config');
const interviewRoutes = require('./routes/interview.routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.urlencoded({ extended: true })); // For Twilio webhooks
app.use(express.json());

// Routes
app.use('/api', interviewRoutes);

// Health check
app.get('/health', (req, res) => {
    res.status(200).send('OK');
});

// Start Server
app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
    console.log(`Public URL: ${config.serverUrl}`);
});
