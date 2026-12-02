const { WebSocketServer } = require('ws');
const { verifyAccessToken } = require('../utils/token');
const { query } = require('../database/pool');
const { ROLES } = require('../constants/roles');
const logger = require('../config/logger');

let wss = null;
let heartbeatInterval = null;

// Indexed O(1) delivery rooms
const userRooms = new Map(); // userId (number) -> Set<ws>
const roleRooms = new Map(); // role (string) -> Set<ws>
const deptRooms = new Map(); // departmentId (number) -> Set<ws>
const customRooms = new Map(); // channel (string) -> Set<ws>

function addToIndex(indexMap, key, ws) {
  if (key === undefined || key === null || key === '') return;
  let set = indexMap.get(key);
  if (!set) {
    set = new Set();
    indexMap.set(key, set);
  }
  set.add(ws);
}

function removeFromIndex(indexMap, key, ws) {
  if (key === undefined || key === null || !indexMap.has(key)) return;
  const set = indexMap.get(key);
  set.delete(ws);
  if (set.size === 0) {
    indexMap.delete(key);
  }
}

function registerClientRooms(ws) {
  addToIndex(userRooms, Number(ws.userId), ws);
  if (ws.departmentId) {
    addToIndex(deptRooms, Number(ws.departmentId), ws);
  }
  if (Array.isArray(ws.roles)) {
    for (const role of ws.roles) {
      addToIndex(roleRooms, role, ws);
    }
  }
}

function unregisterClientRooms(ws) {
  if (ws.userId) {
    removeFromIndex(userRooms, Number(ws.userId), ws);
  }
  if (ws.departmentId) {
    removeFromIndex(deptRooms, Number(ws.departmentId), ws);
  }
  if (Array.isArray(ws.roles)) {
    for (const role of ws.roles) {
      removeFromIndex(roleRooms, role, ws);
    }
  }
  if (ws.subscribedChannels instanceof Set) {
    for (const ch of ws.subscribedChannels) {
      removeFromIndex(customRooms, ch, ws);
    }
    ws.subscribedChannels.clear();
  }
}

function canSubscribeChannel(ws, channel) {
  if (!ws.isAuthenticated || !channel || typeof channel !== 'string') return false;
  const roles = ws.roles || [];
  const isSuper = roles.includes(ROLES.SUPER_ADMIN);
  const isDept = roles.includes(ROLES.DEPARTMENT_ADMIN);
  const isTeacher = roles.includes(ROLES.TEACHER);

  if (channel === 'system:metrics' || channel === 'system:jobs') {
    return isSuper || isDept;
  }
  if (channel === 'proctoring' || channel.startsWith('proctoring:')) {
    return isSuper || isDept || isTeacher;
  }
  return ['notifications', 'announcements', 'timetable', 'complaints'].includes(channel);
}

/**
 * Authenticate a WebSocket connection via first-frame JWT auth payload.
 */
async function authenticateClient(ws, token) {
  if (!token) return false;

  try {
    const decoded = verifyAccessToken(token);
    if (!decoded || !decoded.id) return false;

    const userRes = await query(
      `SELECT id, email, first_name, last_name, is_active, department_id 
       FROM users WHERE id = $1`,
      [decoded.id]
    );

    if (userRes.rows.length === 0 || !userRes.rows[0].is_active) {
      return false;
    }

    const user = userRes.rows[0];
    const rolesRes = await query(
      `SELECT r.name FROM roles r
       JOIN user_roles ur ON ur.role_id = r.id
       WHERE ur.user_id = $1`,
      [user.id]
    );
    const roles = rolesRes.rows.map((r) => r.name);

    unregisterClientRooms(ws);
    if (ws.authTimeout) {
      clearTimeout(ws.authTimeout);
      ws.authTimeout = null;
    }

    ws.userId = Number(user.id);
    ws.email = user.email;
    ws.userName = `${user.first_name} ${user.last_name}`;
    ws.departmentId = user.department_id ? Number(user.department_id) : null;
    ws.roles = roles;
    ws.isAuthenticated = true;
    if (!(ws.subscribedChannels instanceof Set)) {
      ws.subscribedChannels = new Set();
    }

    registerClientRooms(ws);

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
    if (ws.readyState === 1) {
      ws.send(JSON.stringify({
        type: 'auth_error',
        message: 'Authentication failed. Invalid or expired token.',
        timestamp: new Date().toISOString(),
      }));
    }
    return false;
  }
}

function sendSet(targets, event, payload) {
  if (!targets || targets.size === 0) return 0;
  const messageStr = JSON.stringify({
    type: event,
    data: payload,
    timestamp: new Date().toISOString(),
  });

  let sent = 0;
  for (const client of targets) {
    if (client.readyState === 1 && client.isAuthenticated) {
      try {
        client.send(messageStr);
        sent += 1;
      } catch (err) {
        logger.error(`Error sending WebSocket message (${event}): ${err.message}`);
      }
    }
  }
  return sent;
}

/**
 * Initialize WebSocket Server attached to HTTP Server
 */
const initializeWebSocket = (server) => {
  if (wss) return wss;

  wss = new WebSocketServer({ server, path: '/ws', maxPayload: 64 * 1024 });

  wss.on('connection', (ws, req) => {
    ws.isAlive = true;
    ws.isAuthenticated = false;
    ws.subscribedChannels = new Set();

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    const clientIp = req.socket?.remoteAddress || 'unknown';
    logger.info(`WebSocket client connected from ${clientIp}`);

    // Enforce authentication within 8 seconds after TCP upgrade
    ws.authTimeout = setTimeout(() => {
      if (!ws.isAuthenticated && ws.readyState === 1) {
        ws.close(4001, 'Authentication timeout');
      }
    }, 8000);
    ws.authTimeout.unref?.();

    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to UniSmart AI WebSocket Server — authenticate via frame',
      authenticated: false,
      timestamp: new Date().toISOString(),
    }));

    ws.on('message', async (rawMessage) => {
      try {
        const data = JSON.parse(rawMessage.toString());

        if (data.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', timestamp: new Date().toISOString() }));
          return;
        }

        if (data.type === 'auth' || data.type === 'authenticate') {
          await authenticateClient(ws, data.token);
          return;
        }

        if (data.type === 'subscribe' && data.channel) {
          if (canSubscribeChannel(ws, data.channel)) {
            ws.subscribedChannels.add(data.channel);
            addToIndex(customRooms, data.channel, ws);
            ws.send(JSON.stringify({
              type: 'subscribed',
              channel: data.channel,
              timestamp: new Date().toISOString(),
            }));
          } else {
            ws.send(JSON.stringify({
              type: 'auth_error',
              message: `Subscription denied for channel '${data.channel}'.`,
              timestamp: new Date().toISOString(),
            }));
          }
          return;
        }

        if (data.type === 'unsubscribe' && data.channel) {
          ws.subscribedChannels.delete(data.channel);
          removeFromIndex(customRooms, data.channel, ws);
          return;
        }

        logger.debug(`WebSocket message from User ${ws.userId || 'anon'}: ${JSON.stringify(data)}`);
      } catch (err) {
        logger.warn(`Malformed WebSocket message: ${err.message}`);
      }
    });

    ws.on('close', () => {
      if (ws.authTimeout) {
        clearTimeout(ws.authTimeout);
        ws.authTimeout = null;
      }
      unregisterClientRooms(ws);
      logger.info(`WebSocket client disconnected: User ${ws.userId || 'anon'}`);
    });

    ws.on('error', (error) => {
      logger.error('WebSocket connection error:', error);
    });
  });

  if (heartbeatInterval) clearInterval(heartbeatInterval);
  heartbeatInterval = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) {
        unregisterClientRooms(ws);
        return ws.terminate();
      }
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);
  heartbeatInterval.unref?.();

  logger.info('WebSocket server initialized on path /ws with room indexing');
  return wss;
};

const getWSS = () => wss;

/**
 * Broadcast event to all authenticated clients (optionally filtered)
 */
const broadcast = (event, payload, filter = () => true) => {
  if (!wss) return 0;
  const messageStr = JSON.stringify({
    type: event,
    data: payload,
    timestamp: new Date().toISOString(),
  });

  let sent = 0;
  wss.clients.forEach((client) => {
    if (client.readyState === 1 && client.isAuthenticated && filter(client)) {
      try {
        client.send(messageStr);
        sent += 1;
      } catch (err) {
        logger.error(`Error sending WebSocket broadcast: ${err.message}`);
      }
    }
  });
  return sent;
};

const sendToUser = (userId, event, payload) => {
  if (!userId) return 0;
  return sendSet(userRooms.get(Number(userId)), event, payload);
};

const sendToUsers = (userIds, event, payload) => {
  if (!Array.isArray(userIds) || userIds.length === 0) return 0;
  const uniqueSockets = new Set();
  for (const uid of userIds) {
    const sockets = userRooms.get(Number(uid));
    if (sockets) {
      for (const s of sockets) uniqueSockets.add(s);
    }
  }
  return sendSet(uniqueSockets, event, payload);
};

const sendToRole = (role, event, payload) => {
  if (!role) return 0;
  return sendSet(roleRooms.get(role), event, payload);
};

const sendToDepartment = (departmentId, event, payload) => {
  if (!departmentId) return 0;
  return sendSet(deptRooms.get(Number(departmentId)), event, payload);
};

const sendToRoom = (channel, event, payload) => {
  if (!channel) return 0;
  return sendSet(customRooms.get(channel), event, payload);
};

const getWsMetrics = () => {
  let authenticatedConnections = 0;
  if (wss) {
    wss.clients.forEach((client) => {
      if (client.readyState === 1 && client.isAuthenticated) {
        authenticatedConnections += 1;
      }
    });
  }
  return {
    activeConnections: wss ? wss.clients.size : 0,
    authenticatedConnections,
    userRoomsCount: userRooms.size,
    departmentRoomsCount: deptRooms.size,
    subscribedChannelsCount: customRooms.size,
  };
};

module.exports = {
  initializeWebSocket,
  getWSS,
  broadcast,
  sendToUser,
  sendToUsers,
  sendToRole,
  sendToDepartment,
  sendToRoom,
  getWsMetrics,
  // Exported for unit testing room indexing & RBAC subscription rules cleanly
  _internals: {
    authenticateClient,
    canSubscribeChannel,
    registerClientRooms,
    unregisterClientRooms,
    userRooms,
    roleRooms,
    deptRooms,
    customRooms,
  },
};
