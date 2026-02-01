cat > server.js << 'EOF'
const express = require('express');
const bodyParser = require('body-parser');
const app = express();

app.use(bodyParser.json());
app.use(express.static('.'));

// Mock endpoints for demonstration
app.post('/api/reminder', (req, res) => {
    const { phone, message } = req.body;
    console.log(`SMS would be sent to ${phone}: ${message}`);
    res.json({ success: true, message: 'Reminder scheduled' });
});

app.post('/api/emergency', (req, res) => {
    const { phone, patient, missedCount } = req.body;
    console.log(`EMERGENCY ALERT to ${phone}: ${patient} missed ${missedCount} doses`);
    res.json({ success: true, alert: 'sent' });
});

app.post('/api/caregiver', (req, res) => {
    const { caregiverPhone, patientPhone, schedule } = req.body;
    console.log(`Sharing schedule from ${patientPhone} to caregiver ${caregiverPhone}`);
    res.json({ success: true, shared: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});
EOF