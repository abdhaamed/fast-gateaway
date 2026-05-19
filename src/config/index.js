require('dotenv').config();

const requiredEnv = ['JWT_SECRET', 'INTERNAL_AUTH_SECRET'];
requiredEnv.forEach((env) => {
  if (!process.env[env]) {
    console.error(`Error: Environment variable ${env} is missing.`);
    process.exit(1);
  }
});

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  allowedOrigins: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['http://localhost:3000'],
  jwtSecret: process.env.JWT_SECRET,
  internalAuthSecret: process.env.INTERNAL_AUTH_SECRET,
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
    aggregator: process.env.AGGREGATOR_SERVICE_URL || 'http://localhost:3002',
    finance: process.env.FINANCE_SERVICE_URL || 'http://localhost:3003',
    analytics: process.env.ANALYTICS_SERVICE_URL || 'http://localhost:3004',
  },
};
