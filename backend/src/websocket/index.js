const { WebSocketServer } = require('ws');
const { URL } = require('url');
const { verifyAccessToken } = require('../utils/token');
const { query } = require('../database/pool');
const logger = require('../config/logger');

let wss = null;
let heartbeatInterval = null;

/**
 * Authenticate a WebSocket connection by verifying JWT access token
 * and fetching user record with assigned roles from PostgreSQL.
 */
async function authenticateClient(ws, token) {
  if (!token) return false;

  try {
    const decoded = verifyAccessToken(token);
    if (!decoded || !decoded.id) return false;

    // Fetch user and verify active status
    const userRes = await query(
      `SELECT id, email, first_name, last_name, is_active, department_id 
       FROM users WHERE id = $1`,
      [decoded.id]
    );

    if (userRes.rows.length === 0 || !userRes.rows[0].is_active) {
      return false;
    }

    const user = userRes.rows[0];

    // Fetch user roles
    const rolesRes = await query(
      `SELECT r.name FROM roles r
       JOIN user_roles ur ON ur.role_id = r.id
       WHERE ur.user_id = $1`,
      [user.id]
    );
    const roles = rolesRes.rows.map((r) => r.name);

    ws.userId = user.id;
    ws.email = user.email;
    ws.userName = `${user.first_name} ${user.last_name}`;
    ws.departmentId = user.department_id;
    ws.roles = roles;
    ws.isAuthenticated = true;

    ws.send(JSON.stringify({
      type: 'auth_success',
      message: 'Authenticated successfully with UniSmart real-time event bus',
      user: {
        id: ws.userId,
        email: ws.email,
        name: ws.userName,
        roles: ws.roles,
        departmentId: ws.departmentId,
      },
      timestamp: new Date().toISOString(),
    }));

    logger.info(`WebSocket client authenticated: User ID ${ws.userId} (${ws.email}) [${ws.roles.join(', ')}]`);
    return true;
  } catch (err) {
    logger.warn(`WebSocket authentication failed: ${err.message}`);
    ws.send(JSON.stringify({
      type: 'auth_error',
      message: 'Authentication failed. Invalid or expired token.',
      timestamp: new Date().toISOString(),
    }));
    return false;
  }
}

/**
 * Initialize WebSocket Server attached to HTTP Server
 */
const initializeWebSocket = (server) => {
  if (wss) return wss;

  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', async (ws, req) => {
    ws.isAlive = true;
    ws.isAuthenticated = false;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    const clientIp = req.socket.remoteAddress;
    logger.info(`WebSocket client connected from ${clientIp}`);

    // Check if token was provided in the connection URL query string (e.g. /ws?token=...)
    try {
      const url = new URL(req.url, 'http://localhost');
      const token = url.searchParams.get('token');
      if (token) {
        await authenticateClient(ws, token);
      }
    } catch (_e) {
      logger.debug('No query token parsed from WebSocket connection URL');
    }

    // Send welcome handshake message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to UniSmart AI WebSocket Server',
      authenticated: Boolean(ws.isAuthenticated),
      timestamp: new Date().toISOString(),
    }));

    // Handle incoming client messages
    ws.on('message', async (rawMessage) => {
      try {
        const data = JSON.parse(rawMessage.toString());

        // Heartbeat ping
        if (data.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
          return;
        }

        // Post-connection authentication payload
        if (data.type === 'auth' || data.type === 'authenticate') {
          await authenticateClient(ws, data.token);
          return;
        }

        logger.debug(`WebSocket message from User ${ws.userId || 'anon'}: ${JSON.stringify(data)}`);
      } catch (err) {
        logger.warn(`Malformed WebSocket message: ${err.message}`);
      }
    });

    ws.on('close', () => {
      logger.info(`WebSocket client disconnected: User ${ws.userId || 'anon'}`);
    });

    ws.on('error', (error) => {
      logger.error('WebSocket connection error:', error);
    });
  });

  // Keep-alive heartbeat interval every 30 seconds
  if (heartbeatInterval) clearInterval(heartbeatInterval);
  heartbeatInterval = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        logger.debug(`Terminating inactive WebSocket client for User ${ws.userId || 'anon'}`);
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  logger.info('🔌 WebSocket server initialized on path /ws');
  return wss;
};

const getWSS = () => wss;

/**
 * Broadcast event to all connected and matching clients
 */
const broadcast = (event, payload, filter = () => true) => {
  if (!wss) return;
  const messageStr = JSON.stringify({
    type: event,
    data: payload,
    timestamp: new Date().toISOString(),
  });

  wss.clients.forEach((client) => {
    if (client.readyState === 1 && filter(client)) {
      try {
        client.send(messageStr);
      } catch (err) {
        logger.error(`Error sending WebSocket broadcast: ${err.message}`);
      }
    }
  });
};

/**
 * Send event to a specific user across all their open sessions
 */
const sendToUser = (userId, event, payload) => {
  if (!userId) return;
  const targetId = Number(userId);
  broadcast(event, payload, (client) => Number(client.userId) === targetId);
};

/**
 * Send event to an array of user IDs
 */
const sendToUsers = (userIds, event, payload) => {
  if (!Array.isArray(userIds) || userIds.length === 0) return;
  const targetSet = new Set(userIds.map((id) => Number(id)));
  broadcast(event, payload, (client) => targetSet.has(Number(client.userId)));
};

/**
 * Send event to all users having a specific role
 */
const sendToRole = (role, event, payload) => {
  if (!role) return;
  broadcast(event, payload, (client) => Array.isArray(client.roles) && client.roles.includes(role));
};

/**
 * Send event to all users in a specific department
 */
const sendToDepartment = (departmentId, event, payload) => {
  if (!departmentId) return;
  const deptId = Number(departmentId);
  broadcast(event, payload, (client) => Number(client.departmentId) === deptId);
};

module.exports = {
  initializeWebSocket,
  getWSS,
  broadcast,
  sendToUser,
  sendToUsers,
  sendToRole,
  sendToDepartment,
};
