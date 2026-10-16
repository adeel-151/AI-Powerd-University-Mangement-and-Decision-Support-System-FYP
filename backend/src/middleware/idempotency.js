const { StatusCodes } = require('http-status-codes');

/**
 * In-Memory Idempotency Store
 * Key -> { status: 'PENDING' | 'COMPLETED', statusCode, body, createdAt }
 */
const idempotencyStore = new Map();
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// Cleanup keys older than TTL every 10 minutes (skip in test environment)
if (process.env.NODE_ENV !== 'test') {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of idempotencyStore.entries()) {
      if (now - entry.createdAt > IDEMPOTENCY_TTL_MS) {
        idempotencyStore.delete(key);
      }
    }
  }, 600000).unref?.();
}

/**
 * Idempotency Middleware
 * Ensures non-GET mutating requests carrying an Idempotency-Key header are executed exactly once
 */
function idempotency(options = {}) {
  const headerName = options.headerName || 'idempotency-key';

  return (req, res, next) => {
    // Only check mutating requests (POST, PUT, PATCH, DELETE)
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      return next();
    }

    const idempotencyKey = req.headers[headerName] || req.headers[`x-${headerName}`];

    if (!idempotencyKey) {
      return next(); // Key is optional; if omitted, proceed normally
    }

    const key = `idempotency:${req.user ? req.user.id : 'anon'}:${idempotencyKey}`;
    const existing = idempotencyStore.get(key);

    if (existing) {
      if (existing.status === 'PENDING') {
        return res.status(StatusCodes.CONFLICT).json({
          success: false,
          errorCode: 'IDEMPOTENCY_KEY_IN_FLIGHT',
          message: 'A request with this idempotency key is currently processing. Please wait.',
        });
      }

      // Replay completed response
      res.setHeader('X-Cache', 'HIT (Idempotent)');
      res.setHeader('X-Idempotency-Key', idempotencyKey);
      return res.status(existing.statusCode).json(existing.body);
    }

    // Mark as PENDING
    idempotencyStore.set(key, {
      status: 'PENDING',
      createdAt: Date.now(),
    });

    // Intercept response completion
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      idempotencyStore.set(key, {
        status: 'COMPLETED',
        statusCode: res.statusCode,
        body,
        createdAt: Date.now(),
      });
      res.setHeader('X-Idempotency-Key', idempotencyKey);
      return originalJson(body);
    };

    next();
  };
}

module.exports = {
  idempotency,
  idempotencyStore,
};
