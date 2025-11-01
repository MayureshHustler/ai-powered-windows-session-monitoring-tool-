const mongoose = require('mongoose');

const SessionSchema = new mongoose.Schema({
  windowsUsername: {
    type: String,
    required: [true, 'Windows username is required'],
    trim: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // May not be linked to a system user initially
  },
  eventId: {
    type: Number,
    required: [true, 'Event ID is required']
  },
  eventType: {
    type: String,
    enum: ['login', 'logout', 'locked', 'unlocked', 'remote_login', 'remote_logout', 'other'],
    required: [true, 'Event type is required']
  },
  timestamp: {
    type: Date,
    required: [true, 'Timestamp is required'],
    default: Date.now
  },
  duration: {
    type: Number, // Duration in minutes, calculated for logout events
    default: null
  },
  ipAddress: {
    type: String,
    required: false
  },
  hostname: {
    type: String,
    required: false
  },
  logonType: {
    type: Number, // Windows logon type (2: interactive, 3: network, 10: remote, etc.)
    required: false
  },
  source: {
    type: String, // Source of the event (Security, System, etc.)
    required: [true, 'Event source is required']
  },
  rawEventData: {
    type: String, // Raw event data for reference
    required: false
  },
  processed: {
    type: Boolean, // Whether this session has been processed for reporting/analysis
    default: false
  }
});

// Index for faster queries
SessionSchema.index({ windowsUsername: 1, timestamp: -1 });
SessionSchema.index({ eventType: 1, timestamp: -1 });
SessionSchema.index({ userId: 1, timestamp: -1 });

// Virtual for associated anomalies
SessionSchema.virtual('anomalies', {
  ref: 'Anomaly',
  localField: '_id',
  foreignField: 'sessionId',
  justOne: false
});

// Method to calculate session duration
SessionSchema.statics.calculateDuration = async function(logoutSession) {
  if (logoutSession.eventType !== 'logout' && logoutSession.eventType !== 'remote_logout') {
    return null;
  }
  
  // Find the most recent login before this logout
  const loginSession = await this.findOne({
    windowsUsername: logoutSession.windowsUsername,
    eventType: logoutSession.eventType === 'logout' ? 'login' : 'remote_login',
    timestamp: { $lt: logoutSession.timestamp }
  }).sort({ timestamp: -1 });
  
  if (!loginSession) {
    return null;
  }
  
  // Calculate duration in minutes
  const durationMs = logoutSession.timestamp - loginSession.timestamp;
  return Math.round(durationMs / (1000 * 60));
};

module.exports = mongoose.model('Session', SessionSchema);