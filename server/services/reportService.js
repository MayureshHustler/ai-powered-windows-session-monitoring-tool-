const moment = require('moment');
const Session = require('../models/Session');
const User = require('../models/User');
const Anomaly = require('../models/Anomaly');
const Report = require('../models/Report');
const logger = require('../utils/logger');

// Generate a daily report
const generateDailyReport = async (startDate, endDate) => {
  try {
    logger.info(`Generating daily report for ${moment(startDate).format('YYYY-MM-DD')}`);
    
    // Create report record
    const report = new Report({
      reportType: 'daily',
      title: `Daily Session Report - ${moment(startDate).format('YYYY-MM-DD')}`,
      startDate,
      endDate,
      status: 'generating'
    });
    
    await report.save();
    
    // Generate report data
    const reportData = await generateReportData(startDate, endDate);
    
    // Update report with generated data
    report.summary = reportData.summary;
    report.data = reportData.data;
    report.status = 'completed';
    report.htmlContent = generateReportHtml(report);
    
    await report.save();
    logger.info(`Daily report generated successfully`);
    
    return report;
  } catch (error) {
    logger.error('Error generating daily report:', error);
    return null;
  }
};

// Generate a weekly report
const generateWeeklyReport = async (startDate, endDate) => {
  try {
    logger.info(`Generating weekly report from ${moment(startDate).format('YYYY-MM-DD')} to ${moment(endDate).format('YYYY-MM-DD')}`);
    
    // Create report record
    const report = new Report({
      reportType: 'weekly',
      title: `Weekly Session Report - ${moment(startDate).format('YYYY-MM-DD')} to ${moment(endDate).format('YYYY-MM-DD')}`,
      startDate,
      endDate,
      status: 'generating'
    });
    
    await report.save();
    
    // Generate report data
    const reportData = await generateReportData(startDate, endDate);
    
    // Update report with generated data
    report.summary = reportData.summary;
    report.data = reportData.data;
    report.status = 'completed';
    report.htmlContent = generateReportHtml(report);
    
    await report.save();
    logger.info(`Weekly report generated successfully`);
    
    return report;
  } catch (error) {
    logger.error('Error generating weekly report:', error);
    return null;
  }
};

// Generate a custom report for a specific date range
const generateCustomReport = async (startDate, endDate, title) => {
  try {
    logger.info(`Generating custom report from ${moment(startDate).format('YYYY-MM-DD')} to ${moment(endDate).format('YYYY-MM-DD')}`);
    
    // Create report record
    const report = new Report({
      reportType: 'custom',
      title: title || `Custom Session Report - ${moment(startDate).format('YYYY-MM-DD')} to ${moment(endDate).format('YYYY-MM-DD')}`,
      startDate,
      endDate,
      status: 'generating'
    });
    
    await report.save();
    
    // Generate report data
    const reportData = await generateReportData(startDate, endDate);
    
    // Update report with generated data
    report.summary = reportData.summary;
    report.data = reportData.data;
    report.status = 'completed';
    report.htmlContent = generateReportHtml(report);
    
    await report.save();
    logger.info(`Custom report generated successfully`);
    
    return report;
  } catch (error) {
    logger.error('Error generating custom report:', error);
    return null;
  }
};

// Generate report data for a specific date range
const generateReportData = async (startDate, endDate) => {
  try {
    // Get sessions in date range
    const sessions = await Session.find({
      timestamp: { $gte: startDate, $lt: endDate }
    }).sort({ timestamp: 1 });
    
    // Get anomalies in date range
    const anomalies = await Anomaly.find({
      timestamp: { $gte: startDate, $lt: endDate }
    }).sort({ timestamp: 1 });
    
    // Get unique users
    const uniqueWindowsUsernames = [...new Set(sessions.map(s => s.windowsUsername))];
    
    // Calculate total login time and average session duration
    let totalLoginTime = 0;
    let sessionCount = 0;
    
    const logoutSessions = sessions.filter(s => s.eventType === 'logout' && s.duration);
    logoutSessions.forEach(session => {
      if (session.duration) {
        totalLoginTime += session.duration;
        sessionCount++;
      }
    });
    
    const avgSessionDuration = sessionCount > 0 ? Math.round(totalLoginTime / sessionCount) : 0;
    
    // Count anomalies by severity
    const anomaliesBySeverity = {
      low: anomalies.filter(a => a.severity === 'low').length,
      medium: anomalies.filter(a => a.severity === 'medium').length,
      high: anomalies.filter(a => a.severity === 'high').length,
      critical: anomalies.filter(a => a.severity === 'critical').length
    };
    
    // Calculate user stats
    const userStats = [];
    
    for (const windowsUsername of uniqueWindowsUsernames) {
      const userSessions = sessions.filter(s => s.windowsUsername === windowsUsername);
      const userLogoutSessions = userSessions.filter(s => s.eventType === 'logout' && s.duration);
      
      let userTotalLoginTime = 0;
      userLogoutSessions.forEach(session => {
        if (session.duration) {
          userTotalLoginTime += session.duration;
        }
      });
      
      const userAvgSessionDuration = userLogoutSessions.length > 0 
        ? Math.round(userTotalLoginTime / userLogoutSessions.length) 
        : 0;
      
      const userAnomalyCount = anomalies.filter(a => a.windowsUsername === windowsUsername).length;
      
      // Find user in database if exists
      const user = await User.findOne({ windowsUsername });
      
      userStats.push({
        userId: user ? user._id : null,
        windowsUsername,
        totalSessions: userLogoutSessions.length,
        totalLoginTime: userTotalLoginTime,
        avgSessionDuration: userAvgSessionDuration,
        anomalyCount: userAnomalyCount
      });
    }
    
    // Generate chart data (in a real implementation, this would create actual charts)
    // For this example, we'll just create placeholder data
    const loginsByHour = generateLoginsByHourData(sessions);
    const loginsByDay = generateLoginsByDayData(sessions, startDate, endDate);
    const anomaliesByType = generateAnomaliesByTypeData(anomalies);
    const sessionDurationDistribution = generateSessionDurationData(logoutSessions);
    
    // Compile report data
    return {
      summary: {
        totalSessions: sessionCount,
        totalUsers: uniqueWindowsUsernames.length,
        totalLoginTime,
        avgSessionDuration,
        totalAnomalies: anomalies.length,
        anomaliesBySeverity
      },
      data: {
        sessions: sessions.map(s => s._id),
        anomalies: anomalies.map(a => a._id),
        userStats,
        charts: {
          loginsByHour,
          loginsByDay,
          anomaliesByType,
          sessionDurationDistribution
        }
      }
    };
  } catch (error) {
    logger.error('Error generating report data:', error);
    throw error;
  }
};

// Generate HTML for a report
const generateReportHtml = (report) => {
  // This is a simplified version - the actual implementation would be more complex
  // and would include charts, tables, etc.
  
  let html = `
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 20px; color: #333; }
        h1 { color: #2c3e50; }
        h2 { color: #3498db; margin-top: 20px; }
        h3 { color: #2980b9; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        tr:nth-child(even) { background-color: #f9f9f9; }
        .summary-box { background-color: #f8f9fa; border: 1px solid #e9ecef; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
        .chart-container { margin: 20px 0; max-width: 100%; }
        .severity-low { color: #28a745; }
        .severity-medium { color: #ffc107; }
        .severity-high { color: #fd7e14; }
        .severity-critical { color: #dc3545; }
      </style>
    </head>
    <body>
      <h1>${report.title}</h1>
      <p>Report period: ${moment(report.startDate).format('YYYY-MM-DD')} to ${moment(report.endDate).format('YYYY-MM-DD')}</p>
      <hr>
      
      <div class="summary-box">
        <h2>Summary</h2>
        <table>
          <tr>
            <td><strong>Total Sessions:</strong></td>
            <td>${report.summary.totalSessions || 0}</td>
            <td><strong>Total Users:</strong></td>
            <td>${report.summary.totalUsers || 0}</td>
          </tr>
          <tr>
            <td><strong>Total Login Time:</strong></td>
            <td>${formatMinutes(report.summary.totalLoginTime || 0)}</td>
            <td><strong>Average Session Duration:</strong></td>
            <td>${formatMinutes(report.summary.avgSessionDuration || 0)}</td>
          </tr>
          <tr>
            <td><strong>Total Anomalies:</strong></td>
            <td>${report.summary.totalAnomalies || 0}</td>
            <td><strong>Report Generated:</strong></td>
            <td>${moment(report.generatedAt).format('YYYY-MM-DD HH:mm:ss')}</td>
          </tr>
        </table>
      </div>
      
      <h2>Anomalies by Severity</h2>
      <table>
        <tr>
          <th>Severity</th>
          <th>Count</th>
        </tr>
        <tr>
          <td><span class="severity-critical">Critical</span></td>
          <td>${report.summary.anomaliesBySeverity?.critical || 0}</td>
        </tr>
        <tr>
          <td><span class="severity-high">High</span></td>
          <td>${report.summary.anomaliesBySeverity?.high || 0}</td>
        </tr>
        <tr>
          <td><span class="severity-medium">Medium</span></td>
          <td>${report.summary.anomaliesBySeverity?.medium || 0}</td>
        </tr>
        <tr>
          <td><span class="severity-low">Low</span></td>
          <td>${report.summary.anomaliesBySeverity?.low || 0}</td>
        </tr>
      </table>
  `;
  
  // Add user stats if available
  if (report.data.userStats && report.data.userStats.length > 0) {
    html += `
      <h2>User Statistics</h2>
      <table>
        <tr>
          <th>User</th>
          <th>Sessions</th>
          <th>Total Login Time</th>
          <th>Avg Session Duration</th>
          <th>Anomalies</th>
        </tr>
    `;
    
    report.data.userStats.forEach(user => {
      html += `
        <tr>
          <td>${user.windowsUsername}</td>
          <td>${user.totalSessions}</td>
          <td>${formatMinutes(user.totalLoginTime)}</td>
          <td>${formatMinutes(user.avgSessionDuration)}</td>
          <td>${user.anomalyCount}</td>
        </tr>
      `;
    });
    
    html += '</table>';
  }
  
  // Add charts if available
  if (report.data.charts) {
    html += '<h2>Charts</h2>';
    
    if (report.data.charts.loginsByHour) {
      html += `
        <h3>Logins by Hour</h3>
        <div class="chart-container">
          <img src="${report.data.charts.loginsByHour}" alt="Logins by Hour" style="max-width: 100%;">
        </div>
      `;
    }
    
    if (report.data.charts.loginsByDay) {
      html += `
        <h3>Logins by Day</h3>
        <div class="chart-container">
          <img src="${report.data.charts.loginsByDay}" alt="Logins by Day" style="max-width: 100%;">
        </div>
      `;
    }
    
    if (report.data.charts.anomaliesByType) {
      html += `
        <h3>Anomalies by Type</h3>
        <div class="chart-container">
          <img src="${report.data.charts.anomaliesByType}" alt="Anomalies by Type" style="max-width: 100%;">
        </div>
      `;
    }
    
    if (report.data.charts.sessionDurationDistribution) {
      html += `
        <h3>Session Duration Distribution</h3>
        <div class="chart-container">
          <img src="${report.data.charts.sessionDurationDistribution}" alt="Session Duration Distribution" style="max-width: 100%;">
        </div>
      `;
    }
  }
  
  // Add footer
  html += `
      <hr>
      <p>For more details, please visit the <a href="http://localhost:3000/dashboard">Session Monitoring Dashboard</a>.</p>
      <p><small>Generated by AI-Powered Windows Session Monitoring Tool</small></p>
    </body>
    </html>
  `;
  
  return html;
};

// Helper function to format minutes as hours and minutes
const formatMinutes = (minutes) => {
  if (!minutes) return '0m';
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  
  return `${hours}h ${mins}m`;
};

// Generate logins by hour chart data
const generateLoginsByHourData = (sessions) => {
  // In a real implementation, this would generate an actual chart
  // For this example, we'll just return a placeholder
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFeAJ5jHI6SwAAAABJRU5ErkJggg==';
};

// Generate logins by day chart data
const generateLoginsByDayData = (sessions, startDate, endDate) => {
  // In a real implementation, this would generate an actual chart
  // For this example, we'll just return a placeholder
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFeAJ5jHI6SwAAAABJRU5ErkJggg==';
};

// Generate anomalies by type chart data
const generateAnomaliesByTypeData = (anomalies) => {
  // In a real implementation, this would generate an actual chart
  // For this example, we'll just return a placeholder
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFeAJ5jHI6SwAAAABJRU5ErkJggg==';
};

// Generate session duration distribution chart data
const generateSessionDurationData = (sessions) => {
  // In a real implementation, this would generate an actual chart
  // For this example, we'll just return a placeholder
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFeAJ5jHI6SwAAAABJRU5ErkJggg==';
};

module.exports = {
  generateDailyReport,
  generateWeeklyReport,
  generateCustomReport,
  generateReportData,
  generateReportHtml
};