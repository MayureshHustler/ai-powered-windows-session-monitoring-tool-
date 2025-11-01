const express = require('express');
const router = express.Router();
const Session = require('../models/Session');
const User = require('../models/User');
const logger = require('../utils/logger');
const { protect, authorize } = require('../middleware/auth');

/**
 * @route   GET /api/sessions
 * @desc    Get all sessions with pagination
 * @access  Private (Admin)
 */
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    
    // Filtering
    const filter = {};
    
    if (req.query.windowsUsername) {
      filter.windowsUsername = req.query.windowsUsername;
    }
    
    if (req.query.eventType) {
      filter.eventType = req.query.eventType;
    }
    
    // Date range
    if (req.query.startDate || req.query.endDate) {
      filter.timestamp = {};
      
      if (req.query.startDate) {
        filter.timestamp.$gte = new Date(req.query.startDate);
      }
      
      if (req.query.endDate) {
        filter.timestamp.$lte = new Date(req.query.endDate);
      }
    }
    
    // Execute query
    const sessions = await Session.find(filter)
      .sort({ timestamp: -1 })
      .skip(startIndex)
      .limit(limit);
    
    // Get total count
    const total = await Session.countDocuments(filter);
    
    // Pagination result
    const pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
    
    res.status(200).json({
      success: true,
      count: sessions.length,
      pagination,
      data: sessions
    });
  } catch (error) {
    logger.error('Error getting sessions:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/sessions/:id
 * @desc    Get single session
 * @access  Private (Admin)
 */
router.get('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Session not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: session
    });
  } catch (error) {
    logger.error(`Error getting session ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/sessions/user/:windowsUsername
 * @desc    Get sessions for a specific Windows user
 * @access  Private (Admin)
 */
router.get('/user/:windowsUsername', protect, authorize('admin'), async (req, res) => {
  try {
    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;
    
    // Filtering
    const filter = { windowsUsername: req.params.windowsUsername };
    
    if (req.query.eventType) {
      filter.eventType = req.query.eventType;
    }
    
    // Date range
    if (req.query.startDate || req.query.endDate) {
      filter.timestamp = {};
      
      if (req.query.startDate) {
        filter.timestamp.$gte = new Date(req.query.startDate);
      }
      
      if (req.query.endDate) {
        filter.timestamp.$lte = new Date(req.query.endDate);
      }
    }
    
    // Execute query
    const sessions = await Session.find(filter)
      .sort({ timestamp: -1 })
      .skip(startIndex)
      .limit(limit);
    
    // Get total count
    const total = await Session.countDocuments(filter);
    
    // Pagination result
    const pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
    
    res.status(200).json({
      success: true,
      count: sessions.length,
      pagination,
      data: sessions
    });
  } catch (error) {
    logger.error(`Error getting sessions for user ${req.params.windowsUsername}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/sessions/stats/overview
 * @desc    Get session statistics overview
 * @access  Private (Admin)
 */
router.get('/stats/overview', protect, authorize('admin'), async (req, res) => {
  try {
    // Date range
    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
    
    // Total sessions
    const totalSessions = await Session.countDocuments({
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Total login sessions
    const totalLogins = await Session.countDocuments({
      eventType: 'login',
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Total logout sessions
    const totalLogouts = await Session.countDocuments({
      eventType: 'logout',
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Total unique users
    const uniqueUsers = await Session.distinct('windowsUsername', {
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Average session duration
    const logoutSessions = await Session.find({
      eventType: 'logout',
      duration: { $ne: null },
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    let totalDuration = 0;
    logoutSessions.forEach(session => {
      if (session.duration) {
        totalDuration += session.duration;
      }
    });
    
    const avgDuration = logoutSessions.length > 0 ? Math.round(totalDuration / logoutSessions.length) : 0;
    
    // Sessions by day
    const sessionsByDay = await Session.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate, $lte: endDate },
          eventType: 'login'
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        totalSessions,
        totalLogins,
        totalLogouts,
        uniqueUsers: uniqueUsers.length,
        avgDuration,
        sessionsByDay
      }
    });
  } catch (error) {
    logger.error('Error getting session statistics:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/sessions/stats/user/:windowsUsername
 * @desc    Get session statistics for a specific user
 * @access  Private (Admin)
 */
router.get('/stats/user/:windowsUsername', protect, authorize('admin'), async (req, res) => {
  try {
    const { windowsUsername } = req.params;
    
    // Date range
    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
    
    // Total sessions
    const totalSessions = await Session.countDocuments({
      windowsUsername,
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Total login sessions
    const totalLogins = await Session.countDocuments({
      windowsUsername,
      eventType: 'login',
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Total logout sessions
    const totalLogouts = await Session.countDocuments({
      windowsUsername,
      eventType: 'logout',
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Average session duration
    const logoutSessions = await Session.find({
      windowsUsername,
      eventType: 'logout',
      duration: { $ne: null },
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    let totalDuration = 0;
    logoutSessions.forEach(session => {
      if (session.duration) {
        totalDuration += session.duration;
      }
    });
    
    const avgDuration = logoutSessions.length > 0 ? Math.round(totalDuration / logoutSessions.length) : 0;
    
    // Sessions by day
    const sessionsByDay = await Session.aggregate([
      {
        $match: {
          windowsUsername,
          timestamp: { $gte: startDate, $lte: endDate },
          eventType: 'login'
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    // Sessions by hour
    const sessionsByHour = await Session.aggregate([
      {
        $match: {
          windowsUsername,
          timestamp: { $gte: startDate, $lte: endDate },
          eventType: 'login'
        }
      },
      {
        $group: {
          _id: { $hour: '$timestamp' },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        totalSessions,
        totalLogins,
        totalLogouts,
        avgDuration,
        sessionsByDay,
        sessionsByHour
      }
    });
  } catch (error) {
    logger.error(`Error getting session statistics for user ${req.params.windowsUsername}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

module.exports = router;