const { WebSocketServer } = require('ws');
const logger = require('../config/logger');

let wss;

const initializeWebSocket = (server) => {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    logger.info(`WebSocket client connected from ${req.socket.remoteAddress}`);

    ws.on('message', (message) => {
      logger.debug(`WebSocket message received: ${message}`);
      // TODO: Handle incoming messages, authenticate socket, route events
    });

    ws.on('close', () => {
      logger.info('WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      logger.error('WebSocket error:', error);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connection',
      message: 'Connected to UniSmart AI WebSocket server',
      timestamp: new Date().toISOString(),
    }));
  });

  logger.info('WebSocket server initialized');
  return wss;
};

const getWSS = () => wss;

const broadcast = (data, filter = () => true) => {
  if (!wss) return;
  wss.clients.forEach((client) => {
    if (client.readyState === 1 && filter(client)) {
      client.send(JSON.stringify(data));
    }
  });
};

module.exports = { initializeWebSocket, getWSS, broadcast };
