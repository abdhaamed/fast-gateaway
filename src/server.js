const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, () => {
  console.log(`\n🚀 [Gateway] Running on port ${config.port}`);
  console.log(`📡 Auth Service   → ${config.services.auth}`);
  console.log(`📡 Aggregator     → ${config.services.aggregator} (placeholder)`);
  console.log(`🌍 Environment    → ${config.nodeEnv}\n`);
});

// Graceful shutdown
const gracefulShutdown = (signal) => {
  console.log(`\n⚡ ${signal} received. Shutting down gracefully...`);
  server.close(() => {
    console.log('✅ Gateway closed.');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('⚠️  Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
