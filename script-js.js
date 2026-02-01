cat > script.js << 'EOF'
// Sample medication data
let medications = [
    {
        id: 1,
        name: "Metformin",
        dosage: "500mg",
        frequency: "twice",
        times: ["morning", "evening"],
        taken: false,
        missed: false,
        time: "morning"
    },
    {
        id: 2,
        name: "Lisinopril",
        dosage: "10mg",
        frequency: "once",
        times: ["morning"],
        taken: true,
        missed: false,
        time: "morning"
    },
    {
        id: 3,
        name: "Atorvastatin",
        dosage: "20mg",
        frequency: "once",
        times: ["night"],
        taken: false,
        missed: false,
        time: "night"
    }
];

let missedDoses = [];
let caregiverPhone = "";
let emergencyContact = "";
let userPhone = "";
let consecutiveMissed = 0;

// DOM Elements
const medicationList = document.getElementById('medication-list');
const medicationForm = document.getElementById('medication-form');
const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const notificationModal = document.getElementById('notification-modal');
const modalMessage = document.getElementById('modal-message');
const takenBtn = document.getElementById('taken-btn');
const missedBtn = document.getElementById('missed-btn');
const snoozeModalBtn = document.getElementById('snooze-modal-btn');
const shareBtn = document.getElementById('share-btn');
const enableSmsBtn = document.getElementById('enable-sms-btn');
const testAlertBtn = document.getElementById('test-alert-btn');

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    updateStats();
    renderMedications();
    renderMissedDoses();
    setupEventListeners();
    simulateReminder();
});

// Update statistics
function updateStats() {
    const todos = medications.filter(m => !m.taken && !m.missed).length;
    const taken = medications.filter(m => m.taken).length;
    const missed = medications.filter(m => m.missed).length;
    
    document.getElementById('todos').textContent = todos;
    document.getElementById('taken').textContent = taken;
    document.getElementById('missed').textContent = missed;
    document.getElementById('missed-count').textContent = consecutiveMissed;
    
    // Update next reminder
    const nextMed = medications.find(m => !m.taken && !m.missed);
    const nextReminder = document.getElementById('next-reminder');
    if (nextMed) {
        nextReminder.innerHTML = `
            <div class="reminder-time">${nextMed.time.toUpperCase()}</div>
            <div>${nextMed.name} - ${nextMed.dosage}</div>
        `;
    }
}

// Render medications
function renderMedications() {
    if (medications.length === 0) {
        medicationList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-pills"></i>
                <p>No medications scheduled for today. Add your first medication!</p>
            </div>
        `;
        return;
    }
    
    medicationList.innerHTML = medications.map(med => `
        <div class="medication-item">
            <div class="medication-header">
                <div class="medication-name">${med.name}</div>
                <div class="medication-time">${med.time.toUpperCase()}</div>
            </div>
            <div class="medication-details">
                <p><strong>Dosage:</strong> ${med.dosage}</p>
                <p><strong>Frequency:</strong> ${med.frequency} daily</p>
                <p><strong>Status:</strong> 
                    ${med.taken ? '<span style="color: #2ecc71;">✓ Taken</span>' : 
                      med.missed ? '<span style="color: #e74c3c;">✗ Missed</span>' : 
                      '<span style="color: #f39c12;">● Pending</span>'}
                </p>
            </div>
            <div class="medication-actions">
                <button class="btn btn-success btn-small" onclick="markAsTaken(${med.id})">
                    <i class="fas fa-check"></i> Mark as Taken
                </button>
                <button class="btn btn-missed btn-small" onclick="markAsMissed(${med.id})">
                    <i class="fas fa-times"></i> Mark as Missed
                </button>
                <button class="btn btn-secondary btn-small" onclick="removeMedication(${med.id})">
                    <i class="fas fa-trash"></i> Remove
                </button>
            </div>
        </div>
    `).join('');
}

// Render missed doses
function renderMissedDoses() {
    const missedList = document.getElementById('missed-list');
    if (missedDoses.length === 0) {
        missedList.innerHTML = '<p>No missed doses this week. Keep it up!</p>';
        return;
    }
    
    missedList.innerHTML = missedDoses.slice(0, 5).map(dose => `
        <div style="padding: 10px; border-bottom: 1px solid #eee;">
            <strong>${dose.medication}</strong> (${dose.dosage})<br>
            <small>Missed on ${dose.date} at ${dose.time}</small>
        </div>
    `).join('');
}

// Setup event listeners
function setupEventListeners() {
    // Tab switching
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            
            // Update active tab
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            
            // Show corresponding content
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${tabId}-tab`) {
                    content.classList.add('active');
                }
            });
        });
    });
    
    // Add medication form
    medicationForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const name = document.getElementById('med-name').value;
        const dosage = document.getElementById('med-dosage').value;
        const frequency = document.getElementById('med-frequency').value;
        const timeCheckboxes = document.querySelectorAll('input[name="med-time"]:checked');
        const times = Array.from(timeCheckboxes).map(cb => cb.value);
        
        if (times.length === 0) {
            alert('Please select at least one time of day');
            return;
        }
        
        // Create medication for each selected time
        times.forEach(time => {
            const newMed = {
                id: medications.length + 1,
                name,
                dosage,
                frequency,
                times: [time],
                taken: false,
                missed: false,
                time: time
            };
            medications.push(newMed);
        });
        
        // Reset form
        medicationForm.reset();
        
        // Update UI
        renderMedications();
        updateStats();
        
        // Show success message
        alert('Medication added successfully!');
        
        // Switch back to schedule tab
        document.querySelector('[data-tab="schedule"]').click();
    });
    
    // Share with caregiver
    shareBtn.addEventListener('click', function() {
        caregiverPhone = document.getElementById('caregiver-phone').value;
        if (!caregiverPhone) {
            alert('Please enter a phone number');
            return;
        }
        
        document.getElementById('caregiver-status').innerHTML = `
            <i class="fas fa-check-circle" style="color: #2ecc71;"></i>
            Schedule shared with caregiver (${caregiverPhone})
        `;
        
        alert('Schedule shared with caregiver! They will receive updates.');
    });
    
    // Enable SMS
    enableSmsBtn.addEventListener('click', function() {
        userPhone = document.getElementById('user-phone').value;
        if (!userPhone) {
            alert('Please enter your phone number');
            return;
        }
        
        alert(`SMS reminders enabled for ${userPhone}! You'll receive free reminders.`);
        this.innerHTML = '<i class="fas fa-toggle-on"></i> SMS Enabled';
        this.classList.add('btn-success');
    });
    
    // Test emergency alert
    testAlertBtn.addEventListener('click', function() {
        emergencyContact = document.getElementById('emergency-contact').value;
        if (!emergencyContact) {
            alert('Please enter emergency contact phone number');
            return;
        }
        
        alert(`Test alert sent to ${emergencyContact}! In real implementation, this would send an SMS.`);
    });
    
    // Modal buttons
    takenBtn.addEventListener('click', function() {
        notificationModal.style.display = 'none';
        const activeMedId = notificationModal.getAttribute('data-med-id');
        if (activeMedId) markAsTaken(parseInt(activeMedId));
    });
    
    missedBtn.addEventListener('click', function() {
        notificationModal.style.display = 'none';
        const activeMedId = notificationModal.getAttribute('data-med-id');
        if (activeMedId) markAsMissed(parseInt(activeMedId));
    });
    
    snoozeModalBtn.addEventListener('click', function() {
        notificationModal.style.display = 'none';
        alert('Reminder snoozed for 10 minutes');
    });
}

// Medication actions
function markAsTaken(medId) {
    const med = medications.find(m => m.id === medId);
    if (med) {
        med.taken = true;
        med.missed = false;
        consecutiveMissed = 0;
        renderMedications();
        updateStats();
    }
}

function markAsMissed(medId) {
    const med = medications.find(m => m.id === medId);
    if (med) {
        med.taken = false;
        med.missed = true;
        consecutiveMissed++;
        
        // Log missed dose
        const now = new Date();
        missedDoses.unshift({
            medication: med.name,
            dosage: med.dosage,
            date: now.toLocaleDateString(),
            time: med.time
        });
        
        // Check for emergency alert
        if (consecutiveMissed >= 3 && emergencyContact) {
            alert(`EMERGENCY ALERT: 3 consecutive missed doses! Contacting ${emergencyContact}`);
        }
        
        renderMedications();
        renderMissedDoses();
        updateStats();
    }
}

function removeMedication(medId) {
    if (confirm('Are you sure you want to remove this medication?')) {
        medications = medications.filter(m => m.id !== medId);
        renderMedications();
        updateStats();
    }
}

// Simulate reminder (for demo)
function simulateReminder() {
    // Show a reminder after 3 seconds (for demo)
    setTimeout(() => {
        const pendingMeds = medications.filter(m => !m.taken && !m.missed);
        if (pendingMeds.length > 0) {
            const med = pendingMeds[0];
            modalMessage.textContent = `Time to take ${med.name} (${med.dosage})`;
            notificationModal.setAttribute('data-med-id', med.id);
            notificationModal.style.display = 'flex';
        }
    }, 3000);
    
    // Set up periodic reminders every 30 seconds (for demo)
    setInterval(() => {
        const pendingMeds = medications.filter(m => !m.taken && !m.missed);
        if (pendingMeds.length > 0 && Math.random() > 0.7) { // Random chance for demo
            const med = pendingMeds[Math.floor(Math.random() * pendingMeds.length)];
            modalMessage.textContent = `Reminder: Time to take ${med.name} (${med.dosage})`;
            notificationModal.setAttribute('data-med-id', med.id);
            notificationModal.style.display = 'flex';
        }
    }, 30000);
}

// Close modal when clicking outside
window.addEventListener('click', function(e) {
    if (e.target === notificationModal) {
        notificationModal.style.display = 'none';
    }
});
EOF