const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('../config');

/**
 * Aggregator Service Proxy
 * Routes /api/* → Aggregator Service with path rewrite
 */
const aggregatorProxy = createProxyMiddleware({
  target: config.services.aggregator,
  changeOrigin: true,
  timeout: 30000,
  proxyTimeout: 30000,
  pathRewrite: {
    '^/api': '/api',
  },
  on: {
    proxyReq: (proxyReq, req) => {
      // Forward authenticated user info to downstream service if available
      if (req.user) {
        proxyReq.setHeader('X-User-Id', String(req.user.id));
        proxyReq.setHeader('X-User-Email', req.user.email);
      }
      
      // Add internal auth proof header
      proxyReq.setHeader('X-Internal-Auth', config.internalAuthSecret);
    },
    error: (err, req, res) => {
      console.error('[Aggregator Proxy Error]', err.message);
      
      if (err.code === 'ETIMEDOUT') {
        return res.status(504).json({
          success: false,
          message: 'Aggregator service timeout',
        });
      }
      
      if (err.code === 'ECONNREFUSED') {
        return res.status(502).json({
          success: false,
          message: 'Aggregator service is unavailable',
        });
      }

      res.status(502).json({
        success: false,
        message: 'Aggregator service error',
      });
    },
  },
});

module.exports = aggregatorProxy;
