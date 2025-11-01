const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const logger = require('../utils/logger');

// Middleware to protect routes
const { protect, authorize } = require('../middleware/auth');

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user
 * @access  Public
 */
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, windowsUsername, department, role } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with that email or username already exists'
      });
    }

    // Create user
    const user = await User.create({
      username,
      email,
      password,
      windowsUsername,
      department,
      role: role === 'admin' ? 'admin' : 'user' // Only allow admin or user roles
    });

    // Create token
    const token = user.getSignedJwtToken();

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        windowsUsername: user.windowsUsername,
        department: user.department
      }
    });

    logger.info(`New user registered: ${username} (${email})`);
  } catch (error) {
    logger.error('Error in user registration:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Login user and return JWT token
 * @access  Public
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an email and password'
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Update last login time
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Create token
    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        windowsUsername: user.windowsUsername,
        department: user.department
      }
    });

    logger.info(`User logged in: ${user.username} (${user.email})`);
  } catch (error) {
    logger.error('Error in user login:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private
 */
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    logger.error('Error getting user profile:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   PUT /api/auth/updatedetails
 * @desc    Update user details
 * @access  Private
 */
router.put('/updatedetails', protect, async (req, res) => {
  try {
    const fieldsToUpdate = {
      username: req.body.username,
      email: req.body.email,
      windowsUsername: req.body.windowsUsername,
      department: req.body.department,
      receiveReports: req.body.receiveReports,
      reportFrequency: req.body.reportFrequency
    };

    // Remove undefined fields
    Object.keys(fieldsToUpdate).forEach(key => {
      if (fieldsToUpdate[key] === undefined) {
        delete fieldsToUpdate[key];
      }
    });

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: user
    });

    logger.info(`User updated profile: ${user.username} (${user.email})`);
  } catch (error) {
    logger.error('Error updating user details:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   PUT /api/auth/updatepassword
 * @desc    Update password
 * @access  Private
 */
router.put('/updatepassword', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    const isMatch = await user.matchPassword(req.body.currentPassword);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    user.password = req.body.newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });

    logger.info(`User updated password: ${user.username} (${user.email})`);
  } catch (error) {
    logger.error('Error updating password:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Server Error'
    });
  }
});

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user / clear cookie
 * @access  Private
 */
router.post('/logout', protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });

  logger.info(`User logged out: ${req.user.username} (${req.user.email})`);
});

module.exports = router;