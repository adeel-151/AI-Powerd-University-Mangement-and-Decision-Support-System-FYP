const express = require('express');
const { getSystemMetrics, formatPrometheusMetrics } = require('../../middleware/metrics.middleware');
const { cache } = require('../../utils/cache');
const { pool } = require('../../database/pool');
const { getWsMetrics } = require('../../websocket');
const { aiCircuitBreaker } = require('../../utils/circuit-breaker');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

const router = express.Router();

const collectTelemetry = () => {
  const systemMetrics = getSystemMetrics();
  const cacheMetrics = cache.getMetrics();
  const wsMetrics = getWsMetrics();
  const aiCircuitStatus = aiCircuitBreaker.getStatus();

  const dbMetrics = {
    totalConnections: pool.totalCount || 0,
    idleConnections: pool.idleCount || 0,
    waitingClients: pool.waitingCount || 0,
    maxAllowed: 20,
  };

  return { systemMetrics, cacheMetrics, wsMetrics, aiCircuitStatus, dbMetrics };
};

const prometheusHandler = asyncHandler(async (_req, res) => {
  const { cacheMetrics, wsMetrics, aiCircuitStatus, dbMetrics } = collectTelemetry();
  const payload = formatPrometheusMetrics({
    dbMetrics,
    wsMetrics,
    cacheMetrics,
    aiCircuitStatus,
  });

  res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  return res.status(200).send(payload);
});

/**
 * GET /api/v1/metrics
 * Super Admin & Dept Admin monitoring metrics dashboard endpoint
 */
router.get(
  '/',
  authenticate,
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  asyncHandler(async (_req, res) => {
    const { systemMetrics, cacheMetrics, wsMetrics, aiCircuitStatus, dbMetrics } = collectTelemetry();

    return ApiResponse.success(
      res,
      {
        ...systemMetrics,
        database: dbMetrics,
        cache: cacheMetrics,
        websocket: wsMetrics,
        aiCircuitBreaker: aiCircuitStatus,
      },
      'System metrics retrieved',
      { timestamp: new Date().toISOString() }
    );
  })
);

/**
 * GET /api/v1/metrics/prometheus
 * Authenticated admin alias for OpenMetrics/Prometheus text exposition
 */
router.get(
  '/prometheus',
  authenticate,
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  prometheusHandler
);

router.prometheusHandler = prometheusHandler;

module.exports = router;
