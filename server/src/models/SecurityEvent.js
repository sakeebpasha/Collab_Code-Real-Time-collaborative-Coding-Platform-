const mongoose = require('mongoose');

const securityEventSchema = new mongoose.Schema({
  interviewId: { type: String, required: true, index: true },
  roomId:      { type: String, required: true, index: true },
  participantId:{ type: String, required: true, index: true },
  sessionId:   { type: String, required: true, index: true },
  eventType:   { type: String, required: true, index: true },
  severity:    { type: String, enum: ['INFO','LOW','MEDIUM','HIGH','CRITICAL'], default: 'INFO' },
  timestamp:   { type: Date, default: Date.now, index: true },
  metadata:    { type: mongoose.Schema.Types.Mixed, default: {} },
  source:      { type: String, default: 'CLIENT' },
  resolved:    { type: Boolean, default: false },
  resolvedBy:  { type: String, default: null }
});

module.exports = mongoose.model('SecurityEvent', securityEventSchema);
