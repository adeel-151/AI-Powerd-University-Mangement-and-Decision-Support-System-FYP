const express = require('express');
const { getSystemMetrics } = require('../../middleware/metrics.middleware');
const { cache } = require('../../utils/cache');
const { pool } = require('../../database/pool');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

const router = express.Router();

/**
 * GET /api/v1/metrics
 * Super Admin & Dept Admin monitoring metrics dashboard endpoint
 */
router.get(
  '/',
  authenticate,
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  asyncHandler(async (_req, res) => {
    const systemMetrics = getSystemMetrics();
    const cacheMetrics = cache.getMetrics();

    // Query active pool metrics
    const dbMetrics = {
      totalConnections: pool.totalCount,
      idleConnections: pool.idleCount,
      waitingClients: pool.waitingCount,
      maxAllowed: 20,
    };

    return ApiResponse.success(
      res,
      {
        ...systemMetrics,
        database: dbMetrics,
        cache: cacheMetrics,
      },
      'System metrics retrieved',
      { timestamp: new Date().toISOString() }
    );
  })
);

module.exports = router;
