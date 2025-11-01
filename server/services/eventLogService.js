const { EventLogger } = require('node-windows');
const os = require('os');
const Session = require('../models/Session');
const User = require('../models/User');
const logger = require('../utils/logger');

// Event IDs for Windows login/logout events
const EVENT_IDS = {
  LOGIN: 4624, // Successful login
  LOGOUT: 4634, // Successful logout
  LOGOFF_INITIATED: 4647, // User initiated logoff
  LOCKED: 4800, // Workstation locked
  UNLOCKED: 4801, // Workstation unlocked
  FAILED_LOGIN: 4625, // Failed login attempt
};

// Map Windows event IDs to our session event types
const mapEventIdToType = (eventId) => {
  switch (eventId) {
    case EVENT_IDS.LOGIN:
      return 'login';
    case EVENT_IDS.LOGOUT:
    case EVENT_IDS.LOGOFF_INITIATED:
      return 'logout';
    case EVENT_IDS.LOCKED:
      return 'locked';
    case EVENT_IDS.UNLOCKED:
      return 'unlocked';
    default:
      return 'other';
  }
};

// Parse Windows event log entry
const parseEventLogEntry = (entry) => {
  try {
    const eventType = mapEventIdToType(entry.eventId);
    let windowsUsername = '';
    let ipAddress = '';
    let logonType = null;
    
    // Extract data from event data
    if (entry.data) {
      // Different event IDs have different data formats
      if (entry.eventId === EVENT_IDS.LOGIN) {
        // Extract username from login event
        // Format is typically DOMAIN\username or computer\username
        const targetUserNameMatch = /Target.*?Account Name:\s+([^\r\n]+)/i.exec(entry.data);
        if (targetUserNameMatch && targetUserNameMatch[1]) {
          windowsUsername = targetUserNameMatch[1].split('\\').pop(); // Remove domain part
        }
        
        // Extract IP address
        const ipAddressMatch = /Source Network Address:\s+([^\r\n]+)/i.exec(entry.data);
        if (ipAddressMatch && ipAddressMatch[1] && ipAddressMatch[1] !== '-') {
          ipAddress = ipAddressMatch[1];
        }
        
        // Extract logon type
        const logonTypeMatch = /Logon Type:\s+(\d+)/i.exec(entry.data);
        if (logonTypeMatch && logonTypeMatch[1]) {
          logonType = parseInt(logonTypeMatch[1], 10);
        }
      } else if (entry.eventId === EVENT_IDS.LOGOUT || entry.eventId === EVENT_IDS.LOGOFF_INITIATED) {
        // Extract username from logout event
        const accountNameMatch = /Account Name:\s+([^\r\n]+)/i.exec(entry.data);
        if (accountNameMatch && accountNameMatch[1]) {
          windowsUsername = accountNameMatch[1].split('\\').pop(); // Remove domain part
        }
      } else if (entry.eventId === EVENT_IDS.LOCKED || entry.eventId === EVENT_IDS.UNLOCKED) {
        // Extract username from lock/unlock event
        const accountNameMatch = /Account Name:\s+([^\r\n]+)/i.exec(entry.data);
        if (accountNameMatch && accountNameMatch[1]) {
          windowsUsername = accountNameMatch[1].split('\\').pop(); // Remove domain part
        }
      }
    }
    
    return {
      eventId: entry.eventId,
      eventType,
      windowsUsername,
      timestamp: new Date(entry.timeGenerated),
      ipAddress,
      hostname: os.hostname(),
      logonType,
      source: entry.source,
      rawEventData: entry.data
    };
  } catch (error) {
    logger.error('Error parsing event log entry:', error);
    return null;
  }
};

// Process a session event and save to database
const processSessionEvent = async (sessionData) => {
  try {
    if (!sessionData || !sessionData.windowsUsername) {
      logger.warn('Invalid session data, skipping');
      return;
    }
    
    // Find associated user if exists
    const user = await User.findOne({ windowsUsername: sessionData.windowsUsername });
    
    // Create session record
    const session = new Session({
      ...sessionData,
      userId: user ? user._id : null
    });
    
    // For logout events, calculate session duration
    if (sessionData.eventType === 'logout') {
      const duration = await Session.calculateDuration(session);
      if (duration) {
        session.duration = duration;
      }
    }
    
    await session.save();
    logger.info(`Saved ${sessionData.eventType} event for user ${sessionData.windowsUsername}`);
    
    // Update user's last login time if this is a login event
    if (sessionData.eventType === 'login' && user) {
      user.lastLogin = sessionData.timestamp;
      await user.save();
    }
    
    return session;
  } catch (error) {
    logger.error('Error processing session event:', error);
    return null;
  }
};

// Initialize event log monitoring
const initEventLogMonitoring = () => {
  try {
    logger.info('Initializing Windows event log monitoring');
    
    // Create security log watcher
    const securityLog = new EventLogger('Security');
    
    // Watch for relevant events
    securityLog.on('record', (record) => {
      if (Object.values(EVENT_IDS).includes(record.eventId)) {
        logger.debug(`Detected event ID ${record.eventId} in Security log`);
        const sessionData = parseEventLogEntry(record);
        if (sessionData) {
          processSessionEvent(sessionData).catch(err => {
            logger.error('Error in processSessionEvent:', err);
          });
        }
      }
    });
    
    // Handle errors
    securityLog.on('error', (error) => {
      logger.error('Error in security log watcher:', error);
    });
    
    logger.info('Windows event log monitoring initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize Windows event log monitoring:', error);
  }
};

// Function to manually process historical logs (for testing or initial data load)
const processHistoricalLogs = async (days = 7) => {
  // Implementation would depend on how we want to access historical logs
  // This could use PowerShell commands via child_process to extract historical logs
  logger.info(`Processing historical logs for the past ${days} days`);
  // Implementation details would go here
};

module.exports = {
  initEventLogMonitoring,
  processHistoricalLogs,
  EVENT_IDS,
  mapEventIdToType,
  parseEventLogEntry,
  processSessionEvent
};