const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');

/**
 * Auth Service Proxy
 * Routes /api/auth/* → Auth Service with path rewrite
 * Example: /api/auth/register → http://localhost:3001/register
 */
const authProxy = createProxyMiddleware({
  target: config.services.auth,
  changeOrigin: true,
  timeout: 30000,
  proxyTimeout: 30000,
  pathRewrite: {
    '^/api/auth': '', // Strip /api/auth prefix
  },
  on: {
    proxyReq: (proxyReq, req) => {
      // Strip inbound spoofed headers
      proxyReq.removeHeader('x-user-id');
      proxyReq.removeHeader('x-user-email');

      // Forward authenticated user info to downstream service
      if (req.user) {
        proxyReq.setHeader('X-User-Id', String(req.user.id));
        proxyReq.setHeader('X-User-Email', req.user.email);
      }

      // Add internal auth proof header
      proxyReq.setHeader('X-Internal-Auth', config.internalAuthSecret);
    },
    error: (err, req, res) => {
      console.error('[Auth Proxy Error]', err.message);
      
      if (err.code === 'ETIMEDOUT') {
        return res.status(504).json({
          success: false,
          message: 'Auth service timeout',
        });
      }
      
      if (err.code === 'ECONNREFUSED') {
        return res.status(502).json({
          success: false,
          message: 'Auth service is unavailable',
        });
      }

      res.status(502).json({
        success: false,
        message: 'Auth service error',
      });
    },
  },
});

module.exports = authProxy;
