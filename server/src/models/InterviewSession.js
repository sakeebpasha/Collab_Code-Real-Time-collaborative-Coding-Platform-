const mongoose = require('mongoose');

const interviewSessionSchema = new mongoose.Schema({
  interviewId:  { type: String, required: true, index: true },
  roomId:       { type: String, required: true },
  userId:       { type: String, required: true, index: true },
  username:     { type: String, required: true },
  role:         { type: String, enum: ['interviewer','candidate'], required: true },
  sessionId:    { type: String, required: true, unique: true, index: true },
  connectionId: { type: String, default: null },
  status:       { type: String, enum: ['ACTIVE','DISCONNECTED','REVOKED','EXPIRED'], default: 'ACTIVE' },
  violationScore: { type: Number, default: 0 },
  isLocked:     { type: Boolean, default: false },
  lastSeen:     { type: Date, default: Date.now },
  createdAt:    { type: Date, default: Date.now },

  // Security settings (set by interviewer before starting)
  securitySettings: {
    isSecureMode:         { type: Boolean, default: false },
    tabMonitoring:        { type: Boolean, default: true },
    focusMonitoring:      { type: Boolean, default: true },
    fullscreenRequired:   { type: Boolean, default: false },
    clipboardPolicy:      { type: String, enum: ['ALLOW','WARN','BLOCK'], default: 'WARN' },
    shortcutMonitoring:   { type: Boolean, default: true },
    rightClickProtection: { type: Boolean, default: true },
    navMonitoring:        { type: Boolean, default: true },
    idleDetection:        { type: Boolean, default: true },
    idleTimeoutMinutes:   { type: Number, default: 5 },
    warningThreshold:     { type: Number, default: 3 },
    lockThreshold:        { type: Number, default: 5 },
  }
});

module.exports = mongoose.model('InterviewSession', interviewSessionSchema);
