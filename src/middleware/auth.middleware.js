const jwt = require('jsonwebtoken');
const config = require('../config');

// Routes that don't require authentication
const publicPaths = [
  { path: '/api/auth/register', method: 'POST' },
  { path: '/api/auth/login', method: 'POST' },
  { path: '/api/auth/google', method: 'POST' },
  { path: '/api/auth/verify-email', method: 'GET' },
  { path: '/api/auth/resend-verification', method: 'POST' },
  { path: '/health', method: 'GET' },
];

const isPublicPath = (req) => {
  return publicPaths.some(
    (route) =>
      req.path.startsWith(route.path) &&
      (route.method === 'ALL' || req.method === route.method)
  );
};

/**
 * JWT Authentication Middleware
 * Verifies Bearer token from Authorization header.
 * Skips verification for public paths (login, register, etc.)
 */
const authMiddleware = (req, res, next) => {
  // Allow OPTIONS requests (CORS preflight) or public paths
  if (req.method === 'OPTIONS' || isPublicPath(req)) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'No token provided',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (error) {
    console.error('[JWT Verification Failed]:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
    });
  }
};

module.exports = authMiddleware;
