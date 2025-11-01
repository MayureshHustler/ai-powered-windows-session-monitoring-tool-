const express = require('express');
const router = express.Router();
const Anomaly = require('../models/Anomaly');
const Session = require('../models/Session');
const logger = require('../utils/logger');
const { protect, authorize } = require('../middleware/auth');

/**
 * @route   GET /api/anomalies
 * @desc    Get all anomalies with pagination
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
    
    if (req.query.anomalyType) {
      filter.anomalyType = req.query.anomalyType;
    }
    
    if (req.query.severity) {
      filter.severity = req.query.severity;
    }
    
    if (req.query.status) {
      filter.status = req.query.status;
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
    const anomalies = await Anomaly.find(filter)
      .sort({ timestamp: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate('sessionId');
    
    // Get total count
    const total = await Anomaly.countDocuments(filter);
    
    // Pagination result
    const pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
    
    res.status(200).json({
      success: true,
      count: anomalies.length,
      pagination,
      data: anomalies
    });
  } catch (error) {
    logger.error('Error getting anomalies:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/anomalies/:id
 * @desc    Get single anomaly
 * @access  Private (Admin)
 */
router.get('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const anomaly = await Anomaly.findById(req.params.id).populate('sessionId');
    
    if (!anomaly) {
      return res.status(404).json({
        success: false,
        error: 'Anomaly not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: anomaly
    });
  } catch (error) {
    logger.error(`Error getting anomaly ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/anomalies/user/:windowsUsername
 * @desc    Get anomalies for a specific Windows user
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
    
    if (req.query.anomalyType) {
      filter.anomalyType = req.query.anomalyType;
    }
    
    if (req.query.severity) {
      filter.severity = req.query.severity;
    }
    
    if (req.query.status) {
      filter.status = req.query.status;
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
    const anomalies = await Anomaly.find(filter)
      .sort({ timestamp: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate('sessionId');
    
    // Get total count
    const total = await Anomaly.countDocuments(filter);
    
    // Pagination result
    const pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
    
    res.status(200).json({
      success: true,
      count: anomalies.length,
      pagination,
      data: anomalies
    });
  } catch (error) {
    logger.error(`Error getting anomalies for user ${req.params.windowsUsername}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   PUT /api/anomalies/:id
 * @desc    Update anomaly status
 * @access  Private (Admin)
 */
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, reviewNotes } = req.body;
    
    // Find anomaly
    let anomaly = await Anomaly.findById(req.params.id);
    
    if (!anomaly) {
      return res.status(404).json({
        success: false,
        error: 'Anomaly not found'
      });
    }
    
    // Update fields
    anomaly.status = status || anomaly.status;
    anomaly.reviewNotes = reviewNotes || anomaly.reviewNotes;
    anomaly.reviewedBy = req.user.id;
    anomaly.reviewedAt = new Date();
    
    await anomaly.save();
    
    res.status(200).json({
      success: true,
      data: anomaly
    });
    
    logger.info(`Anomaly ${req.params.id} updated to status: ${status} by ${req.user.username}`);
  } catch (error) {
    logger.error(`Error updating anomaly ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/anomalies/stats/overview
 * @desc    Get anomaly statistics overview
 * @access  Private (Admin)
 */
router.get('/stats/overview', protect, authorize('admin'), async (req, res) => {
  try {
    // Date range
    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date(new Date().setDate(new Date().getDate() - 30));
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();
    
    // Total anomalies
    const totalAnomalies = await Anomaly.countDocuments({
      timestamp: { $gte: startDate, $lte: endDate }
    });
    
    // Anomalies by severity
    const anomaliesBySeverity = await Anomaly.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$severity',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Anomalies by type
    const anomaliesByType = await Anomaly.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$anomalyType',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Anomalies by status
    const anomaliesByStatus = await Anomaly.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Anomalies by day
    const anomaliesByDay = await Anomaly.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate, $lte: endDate }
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
    
    // Top users with anomalies
    const topUsersByAnomalies = await Anomaly.aggregate([
      {
        $match: {
          timestamp: { $gte: startDate, $lte: endDate }
        }
      },
      {
        $group: {
          _id: '$windowsUsername',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        totalAnomalies,
        anomaliesBySeverity,
        anomaliesByType,
        anomaliesByStatus,
        anomaliesByDay,
        topUsersByAnomalies
      }
    });
  } catch (error) {
    logger.error('Error getting anomaly statistics:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   POST /api/anomalies/retrain
 * @desc    Retrain anomaly detection model
 * @access  Private (Admin)
 */
router.post('/retrain', protect, authorize('admin'), async (req, res) => {
  try {
    // Import anomaly detection service
    const { retrainModel } = require('../services/anomalyDetectionService');
    
    // Retrain model
    const result = await retrainModel();
    
    if (result) {
      res.status(200).json({
        success: true,
        message: 'Anomaly detection model retrained successfully'
      });
      
      logger.info(`Anomaly detection model retrained by ${req.user.username}`);
    } else {
      res.status(400).json({
        success: false,
        error: 'Failed to retrain anomaly detection model'
      });
    }
  } catch (error) {
    logger.error('Error retraining anomaly detection model:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

module.exports = router;