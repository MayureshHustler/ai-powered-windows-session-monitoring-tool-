const mongoose = require('mongoose');

const AnomalySchema = new mongoose.Schema({
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Session',
    required: [true, 'Session ID is required']
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  windowsUsername: {
    type: String,
    required: [true, 'Windows username is required'],
    trim: true
  },
  anomalyType: {
    type: String,
    enum: [
      'unusual_time', // Login at unusual hours
      'unusual_location', // Login from unusual IP/hostname
      'concurrent_login', // Multiple active sessions
      'rapid_login', // Multiple login attempts in short period
      'after_hours', // Login outside of business hours
      'weekend_login', // Login during weekend
      'short_session', // Very short session duration
      'long_session', // Unusually long session
      'failed_attempts', // Multiple failed login attempts before success
      'other' // Other anomalies
    ],
    required: [true, 'Anomaly type is required']
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: [true, 'Severity level is required']
  },
  confidence: {
    type: Number, // AI confidence score (0-1)
    required: [true, 'Confidence score is required'],
    min: 0,
    max: 1
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  relatedData: {
    type: mongoose.Schema.Types.Mixed, // Additional data related to the anomaly
    required: false
  },
  status: {
    type: String,
    enum: ['new', 'reviewing', 'resolved', 'false_positive', 'ignored'],
    default: 'new'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  reviewNotes: {
    type: String,
    required: false
  },
  reviewedAt: {
    type: Date,
    required: false
  },
  notified: {
    type: Boolean,
    default: false
  }
});

// Indexes for faster queries
AnomalySchema.index({ windowsUsername: 1, timestamp: -1 });
AnomalySchema.index({ anomalyType: 1, severity: 1 });
AnomalySchema.index({ status: 1, severity: 1 });

module.exports = mongoose.model('Anomaly', AnomalySchema);