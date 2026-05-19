const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { createProxyMiddleware } = require('http-proxy-middleware');
const config = require('./config');
const authMiddleware = require('./middleware/auth.middleware');
const { generalLimiter, authLimiter } = require('./middleware/rateLimiter.middleware');
const healthRoute = require('./routes/health.route');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json');

const app = express();

// --- Global Middleware ---
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (config.allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
}));
app.use(morgan(config.nodeEnv === 'production' ? 'combined' : 'dev'));
app.use(generalLimiter);

// --- Swagger UI Documentation ---
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// --- Health Check ---
app.use(healthRoute);

// --- JWT Authentication ---
app.use(authMiddleware);

// --- Proxy Setup Factory ---
const createProxy = (targetUrl) => createProxyMiddleware({
  target: targetUrl,
  changeOrigin: true,
  timeout: 30000,
  proxyTimeout: 30000,
  pathRewrite: (path, req) => req.originalUrl, // Preserve full path like /api/auth/register
  on: {
    proxyReq: (proxyReq, req) => {
      if (req.user) {
        proxyReq.setHeader('X-User-Id', String(req.user.id));
        proxyReq.setHeader('X-User-Email', req.user.email);
      }
      proxyReq.setHeader('X-Internal-Auth', config.internalAuthSecret);
    },
    error: (err, req, res) => {
      console.error(`[Proxy Error] ${targetUrl}`, err.message);
      res.status(502).json({ success: false, message: 'Upstream service error' });
    }
  }
});

// --- Routing Table ---

// 1. Auth Service
app.use('/api/auth', authLimiter, createProxy(config.services.auth));

// 2. Aggregator Service (Dashboard & Budget Remaining)
app.use('/api/dashboard', createProxy(config.services.aggregator));
app.use('/api/budget/remaining', createProxy(config.services.aggregator));

// 3. Analytics Service
const analyticsRoutes = ['/api/analytics', '/api/insights', '/api/financial-health-score', '/api/monthly-recap', '/api/profile/financial', '/api/reports/export'];
analyticsRoutes.forEach(route => {
  app.use(route, createProxy(config.services.analytics));
});

// 4. Finance Service (Catch-all for other /api routes)
app.use('/api', createProxy(config.services.finance));

// --- 404 Handler ---
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
});

module.exports = app;
