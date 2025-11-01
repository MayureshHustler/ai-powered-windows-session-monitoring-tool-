const mongoose = require('mongoose');

const ReportSchema = new mongoose.Schema({
  reportType: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'custom'],
    required: [true, 'Report type is required']
  },
  title: {
    type: String,
    required: [true, 'Report title is required'],
    trim: true
  },
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // System-generated reports may not have a user
  },
  recipients: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  emailsSent: {
    type: Boolean,
    default: false
  },
  emailSentAt: {
    type: Date,
    required: false
  },
  status: {
    type: String,
    enum: ['generating', 'completed', 'error', 'sent'],
    default: 'generating'
  },
  errorMessage: {
    type: String,
    required: false
  },
  summary: {
    totalSessions: {
      type: Number,
      required: false
    },
    totalUsers: {
      type: Number,
      required: false
    },
    totalLoginTime: {
      type: Number, // Total login time in minutes
      required: false
    },
    avgSessionDuration: {
      type: Number, // Average session duration in minutes
      required: false
    },
    totalAnomalies: {
      type: Number,
      required: false
    },
    anomaliesBySeverity: {
      low: { type: Number, default: 0 },
      medium: { type: Number, default: 0 },
      high: { type: Number, default: 0 },
      critical: { type: Number, default: 0 }
    }
  },
  data: {
    // Detailed report data
    sessions: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Session'
    }],
    anomalies: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Anomaly'
    }],
    userStats: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      windowsUsername: String,
      totalSessions: Number,
      totalLoginTime: Number, // in minutes
      avgSessionDuration: Number, // in minutes
      anomalyCount: Number
    }],
    charts: {
      // Base64 encoded chart images or chart data
      loginsByHour: String,
      loginsByDay: String,
      anomaliesByType: String,
      sessionDurationDistribution: String
    }
  },
  htmlContent: {
    type: String, // HTML content of the report for email
    required: false
  }
});

// Indexes for faster queries
ReportSchema.index({ reportType: 1, startDate: -1, endDate: -1 });
ReportSchema.index({ generatedAt: -1 });

module.exports = mongoose.model('Report', ReportSchema);