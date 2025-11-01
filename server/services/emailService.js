const nodemailer = require('nodemailer');
const moment = require('moment');
const User = require('../models/User');
const Report = require('../models/Report');
const Anomaly = require('../models/Anomaly');
const logger = require('../utils/logger');
const { generateDailyReport, generateWeeklyReport } = require('./reportService');

// Create email transporter
let transporter;

// Initialize email service
const initEmailReporting = async () => {
  try {
    logger.info('Initializing email reporting service');
    
    // Create transporter
    transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });
    
    // Verify connection
    await transporter.verify();
    logger.info('Email service connection verified');
    
    // Schedule daily reports
    scheduleDailyReports();
    
    // Schedule weekly reports
    scheduleWeeklyReports();
    
    // Schedule anomaly alerts
    scheduleAnomalyAlerts();
    
    logger.info('Email reporting service initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize email reporting service:', error);
  }
};

// Schedule daily reports
const scheduleDailyReports = () => {
  try {
    const dailyReportTime = process.env.DAILY_REPORT_TIME || '08:00';
    const [hours, minutes] = dailyReportTime.split(':').map(Number);
    
    logger.info(`Scheduling daily reports for ${dailyReportTime}`);
    
    // Calculate time until next report
    const now = new Date();
    const scheduledTime = new Date(now);
    scheduledTime.setHours(hours, minutes, 0, 0);
    
    // If scheduled time is in the past, set for tomorrow
    if (scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }
    
    const timeUntilReport = scheduledTime - now;
    
    // Schedule first report
    setTimeout(() => {
      sendDailyReports();
      
      // Then schedule to run daily
      setInterval(sendDailyReports, 24 * 60 * 60 * 1000);
    }, timeUntilReport);
    
    logger.info(`Daily reports scheduled, first report in ${Math.round(timeUntilReport / (60 * 1000))} minutes`);
  } catch (error) {
    logger.error('Error scheduling daily reports:', error);
  }
};

// Schedule weekly reports
const scheduleWeeklyReports = () => {
  try {
    const weeklyReportDay = parseInt(process.env.WEEKLY_REPORT_DAY || '1', 10); // 0 = Sunday, 1 = Monday, etc.
    const weeklyReportTime = process.env.WEEKLY_REPORT_TIME || '09:00';
    const [hours, minutes] = weeklyReportTime.split(':').map(Number);
    
    logger.info(`Scheduling weekly reports for ${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weeklyReportDay]} at ${weeklyReportTime}`);
    
    // Calculate time until next report
    const now = new Date();
    const scheduledTime = new Date(now);
    scheduledTime.setHours(hours, minutes, 0, 0);
    
    // Set to the next occurrence of the specified day
    const currentDay = scheduledTime.getDay();
    const daysUntilReport = (weeklyReportDay + 7 - currentDay) % 7;
    
    // If it's the same day but the time has passed, schedule for next week
    if (daysUntilReport === 0 && scheduledTime <= now) {
      scheduledTime.setDate(scheduledTime.getDate() + 7);
    } else {
      scheduledTime.setDate(scheduledTime.getDate() + daysUntilReport);
    }
    
    const timeUntilReport = scheduledTime - now;
    
    // Schedule first report
    setTimeout(() => {
      sendWeeklyReports();
      
      // Then schedule to run weekly
      setInterval(sendWeeklyReports, 7 * 24 * 60 * 60 * 1000);
    }, timeUntilReport);
    
    logger.info(`Weekly reports scheduled, first report in ${Math.round(timeUntilReport / (60 * 60 * 1000))} hours`);
  } catch (error) {
    logger.error('Error scheduling weekly reports:', error);
  }
};

// Schedule anomaly alerts
const scheduleAnomalyAlerts = () => {
  try {
    // Check for new high/critical anomalies every hour
    const checkInterval = 60 * 60 * 1000; // 1 hour
    
    setInterval(async () => {
      try {
        await sendAnomalyAlerts();
      } catch (error) {
        logger.error('Error in scheduled anomaly alerts:', error);
      }
    }, checkInterval);
    
    logger.info(`Anomaly alerts scheduled to check every hour`);
  } catch (error) {
    logger.error('Error scheduling anomaly alerts:', error);
  }
};

// Send daily reports
const sendDailyReports = async () => {
  try {
    logger.info('Generating and sending daily reports');
    
    // Generate daily report
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const report = await generateDailyReport(yesterday, today);
    
    if (!report) {
      logger.error('Failed to generate daily report');
      return;
    }
    
    // Find users who want daily reports
    const recipients = await User.find({
      receiveReports: true,
      reportFrequency: { $in: ['daily', 'both'] },
      role: 'admin' // Only admins receive reports
    });
    
    if (recipients.length === 0) {
      logger.info('No recipients configured for daily reports');
      return;
    }
    
    // Send email to each recipient
    for (const user of recipients) {
      await sendReportEmail(user.email, report);
    }
    
    // Update report status
    report.emailsSent = true;
    report.emailSentAt = new Date();
    report.status = 'sent';
    report.recipients = recipients.map(user => user._id);
    await report.save();
    
    logger.info(`Daily report sent to ${recipients.length} recipients`);
  } catch (error) {
    logger.error('Error sending daily reports:', error);
  }
};

// Send weekly reports
const sendWeeklyReports = async () => {
  try {
    logger.info('Generating and sending weekly reports');
    
    // Generate weekly report
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 7);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date();
    endDate.setHours(0, 0, 0, 0);
    
    const report = await generateWeeklyReport(startDate, endDate);
    
    if (!report) {
      logger.error('Failed to generate weekly report');
      return;
    }
    
    // Find users who want weekly reports
    const recipients = await User.find({
      receiveReports: true,
      reportFrequency: { $in: ['weekly', 'both'] },
      role: 'admin' // Only admins receive reports
    });
    
    if (recipients.length === 0) {
      logger.info('No recipients configured for weekly reports');
      return;
    }
    
    // Send email to each recipient
    for (const user of recipients) {
      await sendReportEmail(user.email, report);
    }
    
    // Update report status
    report.emailsSent = true;
    report.emailSentAt = new Date();
    report.status = 'sent';
    report.recipients = recipients.map(user => user._id);
    await report.save();
    
    logger.info(`Weekly report sent to ${recipients.length} recipients`);
  } catch (error) {
    logger.error('Error sending weekly reports:', error);
  }
};

// Send anomaly alerts
const sendAnomalyAlerts = async () => {
  try {
    // Find new high/critical anomalies that haven't been notified
    const newAnomalies = await Anomaly.find({
      severity: { $in: ['high', 'critical'] },
      notified: false
    }).populate('sessionId');
    
    if (newAnomalies.length === 0) {
      return;
    }
    
    logger.info(`Found ${newAnomalies.length} new high/critical anomalies to notify`);
    
    // Find admin users to notify
    const admins = await User.find({ role: 'admin' });
    
    if (admins.length === 0) {
      logger.warn('No admin users found to notify about anomalies');
      return;
    }
    
    // Group anomalies by type for better reporting
    const anomaliesByType = {};
    newAnomalies.forEach(anomaly => {
      if (!anomaliesByType[anomaly.anomalyType]) {
        anomaliesByType[anomaly.anomalyType] = [];
      }
      anomaliesByType[anomaly.anomalyType].push(anomaly);
    });
    
    // Create email content
    const subject = `[ALERT] ${newAnomalies.length} New Security Anomalies Detected`;
    
    let htmlContent = `
      <h2>Security Anomaly Alert</h2>
      <p>The following security anomalies have been detected:</p>
    `;
    
    // Add anomalies by type
    for (const [type, anomalies] of Object.entries(anomaliesByType)) {
      htmlContent += `
        <h3>${formatAnomalyType(type)} (${anomalies.length})</h3>
        <table border="1" cellpadding="5" cellspacing="0" style="border-collapse: collapse;">
          <tr>
            <th>User</th>
            <th>Timestamp</th>
            <th>Severity</th>
            <th>Description</th>
          </tr>
      `;
      
      anomalies.forEach(anomaly => {
        htmlContent += `
          <tr>
            <td>${anomaly.windowsUsername}</td>
            <td>${moment(anomaly.timestamp).format('YYYY-MM-DD HH:mm:ss')}</td>
            <td style="color: ${anomaly.severity === 'critical' ? 'red' : 'orange'};">${anomaly.severity.toUpperCase()}</td>
            <td>${anomaly.description}</td>
          </tr>
        `;
      });
      
      htmlContent += '</table><br>';
    }
    
    // Add link to dashboard
    htmlContent += `
      <p>Please log in to the <a href="http://localhost:3000/dashboard/anomalies">Security Dashboard</a> for more details and to take action.</p>
    `;
    
    // Send email to all admins
    for (const admin of admins) {
      await sendEmail(admin.email, subject, htmlContent);
    }
    
    // Mark anomalies as notified
    await Anomaly.updateMany(
      { _id: { $in: newAnomalies.map(a => a._id) } },
      { notified: true }
    );
    
    logger.info(`Sent anomaly alerts to ${admins.length} administrators`);
  } catch (error) {
    logger.error('Error sending anomaly alerts:', error);
  }
};

// Send report email
const sendReportEmail = async (recipient, report) => {
  try {
    const subject = report.title;
    const htmlContent = report.htmlContent || generateReportHtml(report);
    
    await sendEmail(recipient, subject, htmlContent);
    logger.info(`Report email sent to ${recipient}`);
    return true;
  } catch (error) {
    logger.error(`Error sending report email to ${recipient}:`, error);
    return false;
  }
};

// Send email
const sendEmail = async (to, subject, htmlContent) => {
  try {
    const mailOptions = {
      from: `"Session Monitor" <${process.env.EMAIL_FROM}>`,
      to,
      subject,
      html: htmlContent
    };
    
    const info = await transporter.sendMail(mailOptions);
    logger.debug(`Email sent: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error('Error sending email:', error);
    throw error;
  }
};

// Generate HTML for a report
const generateReportHtml = (report) => {
  // This is a simplified version - the actual implementation would be more complex
  // and would include charts, tables, etc.
  
  let html = `
    <h1>${report.title}</h1>
    <p>Report period: ${moment(report.startDate).format('YYYY-MM-DD')} to ${moment(report.endDate).format('YYYY-MM-DD')}</p>
    <hr>
    
    <h2>Summary</h2>
    <ul>
      <li>Total Sessions: ${report.summary.totalSessions || 0}</li>
      <li>Total Users: ${report.summary.totalUsers || 0}</li>
      <li>Average Session Duration: ${report.summary.avgSessionDuration || 0} minutes</li>
      <li>Total Anomalies: ${report.summary.totalAnomalies || 0}</li>
    </ul>
    
    <h3>Anomalies by Severity</h3>
    <ul>
      <li>Critical: ${report.summary.anomaliesBySeverity?.critical || 0}</li>
      <li>High: ${report.summary.anomaliesBySeverity?.high || 0}</li>
      <li>Medium: ${report.summary.anomaliesBySeverity?.medium || 0}</li>
      <li>Low: ${report.summary.anomaliesBySeverity?.low || 0}</li>
    </ul>
  `;
  
  // Add charts if available
  if (report.data.charts) {
    if (report.data.charts.loginsByHour) {
      html += `
        <h3>Logins by Hour</h3>
        <img src="${report.data.charts.loginsByHour}" alt="Logins by Hour" style="max-width: 100%;">
      `;
    }
    
    if (report.data.charts.anomaliesByType) {
      html += `
        <h3>Anomalies by Type</h3>
        <img src="${report.data.charts.anomaliesByType}" alt="Anomalies by Type" style="max-width: 100%;">
      `;
    }
  }
  
  // Add link to dashboard
  html += `
    <p>For more details, please visit the <a href="http://localhost:3000/dashboard">Session Monitoring Dashboard</a>.</p>
  `;
  
  return html;
};

// Format anomaly type for display
const formatAnomalyType = (type) => {
  return type
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

module.exports = {
  initEmailReporting,
  sendDailyReports,
  sendWeeklyReports,
  sendAnomalyAlerts,
  sendEmail
};