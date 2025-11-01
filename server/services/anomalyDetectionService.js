const brain = require('brain.js');
const moment = require('moment');
const Session = require('../models/Session');
const Anomaly = require('../models/Anomaly');
const User = require('../models/User');
const logger = require('../utils/logger');

// Initialize neural network
const net = new brain.NeuralNetwork({
  hiddenLayers: [10, 5],
  activation: 'sigmoid'
});

// Training data cache
let trainingData = [];
let modelTrained = false;
let lastTrainingTime = null;

// Initialize anomaly detection
const initAnomalyDetection = async () => {
  try {
    logger.info('Initializing anomaly detection service');
    
    // Initial training of the model
    await trainModel();
    
    // Set up interval for periodic detection
    const intervalMinutes = process.env.ANOMALY_DETECTION_INTERVAL || 60;
    setInterval(async () => {
      try {
        await detectAnomalies();
      } catch (error) {
        logger.error('Error in scheduled anomaly detection:', error);
      }
    }, intervalMinutes * 60 * 1000);
    
    logger.info('Anomaly detection service initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize anomaly detection service:', error);
  }
};

// Train the neural network model with historical session data
const trainModel = async () => {
  try {
    logger.info('Training anomaly detection model');
    
    // Get historical session data (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const sessions = await Session.find({
      timestamp: { $gte: thirtyDaysAgo },
      eventType: 'login'
    }).sort({ timestamp: 1 });
    
    if (sessions.length < 10) {
      logger.warn('Not enough session data for training. Need at least 10 sessions.');
      return false;
    }
    
    // Prepare training data
    trainingData = sessions.map(session => {
      const timestamp = moment(session.timestamp);
      return {
        input: {
          hour: timestamp.hour() / 24, // Normalize to 0-1
          dayOfWeek: timestamp.day() / 7, // Normalize to 0-1
          isWeekend: (timestamp.day() === 0 || timestamp.day() === 6) ? 1 : 0,
          logonType: session.logonType ? session.logonType / 10 : 0.2 // Normalize to 0-1
        },
        output: { normal: 1 } // All historical data is considered normal
      };
    });
    
    // Train the network
    net.train(trainingData, {
      iterations: 2000,
      errorThresh: 0.005,
      log: true,
      logPeriod: 500
    });
    
    modelTrained = true;
    lastTrainingTime = new Date();
    logger.info(`Model trained successfully with ${trainingData.length} sessions`);
    return true;
  } catch (error) {
    logger.error('Error training anomaly detection model:', error);
    return false;
  }
};

// Detect anomalies in recent sessions
const detectAnomalies = async () => {
  try {
    if (!modelTrained) {
      logger.warn('Anomaly detection model not trained yet');
      await trainModel();
      if (!modelTrained) return;
    }
    
    logger.info('Running anomaly detection on recent sessions');
    
    // Get recent sessions that haven't been processed for anomalies
    const recentSessions = await Session.find({
      processed: false,
      eventType: 'login'
    }).sort({ timestamp: -1 }).limit(100);
    
    if (recentSessions.length === 0) {
      logger.info('No new sessions to process for anomalies');
      return;
    }
    
    logger.info(`Processing ${recentSessions.length} sessions for anomalies`);
    
    // Process each session
    for (const session of recentSessions) {
      await detectSessionAnomalies(session);
      
      // Mark session as processed
      session.processed = true;
      await session.save();
    }
    
    logger.info('Anomaly detection completed');
  } catch (error) {
    logger.error('Error in anomaly detection:', error);
  }
};

// Detect anomalies for a specific session
const detectSessionAnomalies = async (session) => {
  try {
    const timestamp = moment(session.timestamp);
    const hour = timestamp.hour();
    const dayOfWeek = timestamp.day();
    const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);
    
    // Prepare input for the neural network
    const input = {
      hour: hour / 24,
      dayOfWeek: dayOfWeek / 7,
      isWeekend: isWeekend ? 1 : 0,
      logonType: session.logonType ? session.logonType / 10 : 0.2
    };
    
    // Run prediction
    const result = net.run(input);
    const normalityScore = result.normal || 0;
    const anomalyScore = 1 - normalityScore;
    
    // Determine if this is an anomaly based on threshold
    const threshold = parseFloat(process.env.ANOMALY_THRESHOLD) || 0.8;
    
    if (anomalyScore > threshold) {
      // This is an anomaly
      await createAnomalyRecord(session, 'unusual_time', anomalyScore);
    }
    
    // Check for after-hours login (9pm - 6am)
    if (hour < 6 || hour >= 21) {
      await createAnomalyRecord(session, 'after_hours', 0.9);
    }
    
    // Check for weekend login
    if (isWeekend) {
      await createAnomalyRecord(session, 'weekend_login', 0.85);
    }
    
    // Check for concurrent logins
    await detectConcurrentLogins(session);
    
    // Check for rapid successive logins
    await detectRapidLogins(session);
    
    return true;
  } catch (error) {
    logger.error(`Error detecting anomalies for session ${session._id}:`, error);
    return false;
  }
};

// Create an anomaly record
const createAnomalyRecord = async (session, anomalyType, confidence) => {
  try {
    // Determine severity based on confidence and type
    let severity = 'low';
    if (confidence > 0.95) severity = 'critical';
    else if (confidence > 0.9) severity = 'high';
    else if (confidence > 0.85) severity = 'medium';
    
    // Create description based on anomaly type
    let description = '';
    switch (anomalyType) {
      case 'unusual_time':
        description = `Unusual login time detected at ${moment(session.timestamp).format('HH:mm')} on ${moment(session.timestamp).format('dddd, MMMM Do YYYY')}`;
        break;
      case 'after_hours':
        description = `After-hours login detected at ${moment(session.timestamp).format('HH:mm')} on ${moment(session.timestamp).format('dddd, MMMM Do YYYY')}`;
        break;
      case 'weekend_login':
        description = `Weekend login detected on ${moment(session.timestamp).format('dddd, MMMM Do YYYY')} at ${moment(session.timestamp).format('HH:mm')}`;
        break;
      case 'concurrent_login':
        description = `Concurrent login detected from multiple locations`;
        break;
      case 'rapid_login':
        description = `Multiple rapid logins detected within a short time period`;
        break;
      default:
        description = `Anomalous login behavior detected`;
    }
    
    // Create the anomaly record
    const anomaly = new Anomaly({
      sessionId: session._id,
      userId: session.userId,
      windowsUsername: session.windowsUsername,
      anomalyType,
      severity,
      confidence,
      description,
      timestamp: new Date(),
      relatedData: {
        loginTime: session.timestamp,
        ipAddress: session.ipAddress,
        hostname: session.hostname,
        logonType: session.logonType
      }
    });
    
    await anomaly.save();
    logger.info(`Created ${severity} ${anomalyType} anomaly for user ${session.windowsUsername}`);
    return anomaly;
  } catch (error) {
    logger.error('Error creating anomaly record:', error);
    return null;
  }
};

// Detect concurrent logins from different locations
const detectConcurrentLogins = async (session) => {
  try {
    // Find active sessions for the same user from different IPs/hostnames
    const activeTime = new Date(session.timestamp);
    activeTime.setHours(activeTime.getHours() - 1); // Look for sessions in the last hour
    
    const concurrentSessions = await Session.find({
      windowsUsername: session.windowsUsername,
      _id: { $ne: session._id },
      eventType: 'login',
      timestamp: { $gte: activeTime, $lte: session.timestamp }
    });
    
    // Check if there are sessions from different IPs or hostnames
    const differentLocationSessions = concurrentSessions.filter(s => 
      (s.ipAddress && session.ipAddress && s.ipAddress !== session.ipAddress) ||
      (s.hostname && session.hostname && s.hostname !== session.hostname)
    );
    
    if (differentLocationSessions.length > 0) {
      await createAnomalyRecord(session, 'concurrent_login', 0.95);
      return true;
    }
    
    return false;
  } catch (error) {
    logger.error('Error detecting concurrent logins:', error);
    return false;
  }
};

// Detect rapid successive logins
const detectRapidLogins = async (session) => {
  try {
    // Look for multiple logins in a short time period (e.g., 5 minutes)
    const startTime = new Date(session.timestamp);
    startTime.setMinutes(startTime.getMinutes() - 5);
    
    const recentLogins = await Session.find({
      windowsUsername: session.windowsUsername,
      eventType: 'login',
      timestamp: { $gte: startTime, $lt: session.timestamp }
    }).count();
    
    if (recentLogins >= 3) { // 3 or more logins in 5 minutes is suspicious
      await createAnomalyRecord(session, 'rapid_login', 0.9);
      return true;
    }
    
    return false;
  } catch (error) {
    logger.error('Error detecting rapid logins:', error);
    return false;
  }
};

// Retrain model with new data
const retrainModel = async () => {
  try {
    // Check if we need to retrain (e.g., once a day)
    if (lastTrainingTime) {
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);
      
      if (lastTrainingTime > oneDayAgo) {
        logger.info('Model was trained recently, skipping retraining');
        return false;
      }
    }
    
    return await trainModel();
  } catch (error) {
    logger.error('Error retraining model:', error);
    return false;
  }
};

module.exports = {
  initAnomalyDetection,
  trainModel,
  detectAnomalies,
  detectSessionAnomalies,
  retrainModel
};