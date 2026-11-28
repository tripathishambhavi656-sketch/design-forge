const express = require('express');
const router = express.Router();
const authService = require('../services/authService');
const { authenticate } = require('../middleware/auth');

/**
 * POST /api/auth/register
 * Registers a new learner account.
 */
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Name, email, and password are all required.'
      });
    }

    const result = await authService.register({ name, email, password });
    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: result
    });
  } catch (error) {
    if (error.message.includes('already exists') || error.message.includes('must be') || error.message.includes('valid email')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }
    next(error);
  }
});

/**
 * POST /api/auth/login
 * Authenticates user credentials and issues a JWT token.
 */
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required.'
      });
    }

    const result = await authService.login({ email, password });
    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: result
    });
  } catch (error) {
    if (error.message.includes('Invalid email or password') || error.message.includes('required')) {
      return res.status(401).json({
        success: false,
        error: error.message
      });
    }
    next(error);
  }
});

/**
 * POST /api/auth/logout
 * Stateless token logout endpoint.
 */
router.post('/logout', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.'
  });
});

/**
 * GET /api/auth/me
 * Retrieves current authenticated user profile.
 */
router.get('/me', authenticate, (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user
    }
  });
});

/**
 * GET /api/auth/dashboard
 * Retrieves current authenticated user's practice progress and attempt statistics.
 */
router.get('/dashboard', authenticate, async (req, res, next) => {
  try {
    const dashboard = await authService.getUserDashboard(req.user.id);
    res.status(200).json({
      success: true,
      data: dashboard
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
