const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Session = require('../models/Session');
const logger = require('../utils/logger');
const { protect, authorize } = require('../middleware/auth');

/**
 * @route   GET /api/users
 * @desc    Get all users with pagination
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
    
    if (req.query.role) {
      filter.role = req.query.role;
    }
    
    if (req.query.department) {
      filter.department = req.query.department;
    }
    
    if (req.query.active !== undefined) {
      filter.active = req.query.active === 'true';
    }
    
    // Search by username or email
    if (req.query.search) {
      filter.$or = [
        { username: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { windowsUsername: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    
    // Execute query
    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(startIndex)
      .limit(limit);
    
    // Get total count
    const total = await User.countDocuments(filter);
    
    // Pagination result
    const pagination = {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit)
    };
    
    res.status(200).json({
      success: true,
      count: users.length,
      pagination,
      data: users
    });
  } catch (error) {
    logger.error('Error getting users:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/users/:id
 * @desc    Get single user
 * @access  Private (Admin or Same User)
 */
router.get('/:id', protect, async (req, res) => {
  try {
    // Check if user is admin or the same user
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to access this user'
      });
    }
    
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error(`Error getting user ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private (Admin or Same User)
 */
router.put('/:id', protect, async (req, res) => {
  try {
    // Check if user is admin or the same user
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this user'
      });
    }
    
    // Get user
    let user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Prevent non-admin users from changing their role
    if (req.user.role !== 'admin' && req.body.role) {
      delete req.body.role;
    }
    
    // Prevent password update through this route
    if (req.body.password) {
      delete req.body.password;
    }
    
    // Update user
    user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).select('-password');
    
    res.status(200).json({
      success: true,
      data: user
    });
    
    logger.info(`User ${user.username} updated by ${req.user.username}`);
  } catch (error) {
    logger.error(`Error updating user ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user
 * @access  Private (Admin)
 */
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    // Prevent deleting the last admin
    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });
      
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete the last admin user'
        });
      }
    }
    
    await user.remove();
    
    res.status(200).json({
      success: true,
      message: 'User deleted successfully'
    });
    
    logger.info(`User ${user.username} deleted by ${req.user.username}`);
  } catch (error) {
    logger.error(`Error deleting user ${req.params.id}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/users/windows/:windowsUsername
 * @desc    Get user by Windows username
 * @access  Private (Admin)
 */
router.get('/windows/:windowsUsername', protect, authorize('admin'), async (req, res) => {
  try {
    const user = await User.findOne({
      windowsUsername: req.params.windowsUsername
    }).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error(`Error getting user by Windows username ${req.params.windowsUsername}:`, error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/users/stats/overview
 * @desc    Get user statistics overview
 * @access  Private (Admin)
 */
router.get('/stats/overview', protect, authorize('admin'), async (req, res) => {
  try {
    // Total users
    const totalUsers = await User.countDocuments();
    
    // Users by role
    const usersByRole = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Users by department
    const usersByDepartment = await User.aggregate([
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Active vs inactive users
    const activeUsers = await User.countDocuments({ active: true });
    const inactiveUsers = totalUsers - activeUsers;
    
    // Recently created users (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentUsers = await User.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });
    
    // Users with most sessions (top 5)
    const usersWithMostSessions = await Session.aggregate([
      {
        $group: {
          _id: '$windowsUsername',
          sessionCount: { $sum: 1 }
        }
      },
      { $sort: { sessionCount: -1 } },
      { $limit: 5 }
    ]);
    
    // Map Windows usernames to user data
    const topUsers = [];
    for (const userStat of usersWithMostSessions) {
      const user = await User.findOne({ windowsUsername: userStat._id }).select('username email department');
      
      topUsers.push({
        windowsUsername: userStat._id,
        sessionCount: userStat.sessionCount,
        user: user || null
      });
    }
    
    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        recentUsers,
        usersByRole,
        usersByDepartment,
        topUsers
      }
    });
  } catch (error) {
    logger.error('Error getting user statistics:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   POST /api/users/bulk-import
 * @desc    Import multiple users from CSV or JSON
 * @access  Private (Admin)
 */
router.post('/bulk-import', protect, authorize('admin'), async (req, res) => {
  try {
    const { users } = req.body;
    
    if (!users || !Array.isArray(users) || users.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an array of users to import'
      });
    }
    
    const results = {
      total: users.length,
      successful: 0,
      failed: 0,
      errors: []
    };
    
    for (const userData of users) {
      try {
        // Check if user already exists
        const existingUser = await User.findOne({
          $or: [
            { email: userData.email },
            { username: userData.username },
            { windowsUsername: userData.windowsUsername }
          ]
        });
        
        if (existingUser) {
          results.failed++;
          results.errors.push({
            user: userData.username || userData.email || userData.windowsUsername,
            error: 'User already exists'
          });
          continue;
        }
        
        // Create new user
        await User.create(userData);
        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          user: userData.username || userData.email || userData.windowsUsername,
          error: error.message
        });
      }
    }
    
    res.status(200).json({
      success: true,
      data: results
    });
    
    logger.info(`Bulk import of ${results.successful} users completed by ${req.user.username}`);
  } catch (error) {
    logger.error('Error during bulk user import:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

module.exports = router;