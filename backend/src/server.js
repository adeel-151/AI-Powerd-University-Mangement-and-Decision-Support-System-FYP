require('dotenv').config();
require('express-async-errors');

const app = require('./app');
const { createServer } = require('http');
const { initializeWebSocket } = require('./websocket');
const { featureFlagService } = require('./services/feature-flag.service');
const logger = require('./config/logger');

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

const httpServer = createServer(app);

// Initialize WebSocket server
initializeWebSocket(httpServer);

httpServer.listen(PORT, () => {
  featureFlagService.loadFromDatabase();
  logger.info(`🚀 UniSmart AI Backend running on port ${PORT} in ${NODE_ENV} mode`);
  logger.info(`📡 API available at http://localhost:${PORT}/api/v1`);
  logger.info(`🔌 WebSocket server initialized`);
});

// Graceful shutdown
const gracefulShutdown = (signal) => {
  logger.info(`${signal} received. Starting graceful shutdown...`);
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});
