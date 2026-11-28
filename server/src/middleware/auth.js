const authService = require('../services/authService');

/**
 * Authentication Middleware
 * Enforces valid JWT authentication token on protected endpoints.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required. Please log in.'
      });
    }

    const token = authHeader.substring(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Authentication token is required.'
      });
    }

    const decoded = authService.verifyToken(token);
    if (!decoded || !decoded.id) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired authentication token. Please log in again.'
      });
    }

    const user = await authService.getUserById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'User account not found.'
      });
    }

    req.user = user.toJSON();
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      error: 'Authentication failed.'
    });
  }
}

/**
 * Optional Authentication Middleware
 * Populates req.user if a valid token is provided, otherwise leaves req.user = null.
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7).trim();
      if (token) {
        const decoded = authService.verifyToken(token);
        if (decoded && decoded.id) {
          const user = await authService.getUserById(decoded.id);
          if (user) {
            req.user = user.toJSON();
            return next();
          }
        }
      }
    }
  } catch (err) {
    // Non-fatal for optional auth
  }

  req.user = null;
  next();
}

module.exports = {
  authenticate,
  optionalAuth
};
