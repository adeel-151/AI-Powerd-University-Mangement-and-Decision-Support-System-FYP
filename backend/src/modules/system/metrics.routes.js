const express = require('express');
const { StatusCodes } = require('http-status-codes');
const { getSystemMetrics } = require('../../middleware/metrics.middleware');
const { cache } = require('../../utils/cache');
const { pool } = require('../../database/pool');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

/**
 * GET /api/v1/metrics
 * Super Admin & Dept Admin monitoring metrics dashboard endpoint
 */
router.get(
  '/',
  authenticate,
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  async (_req, res) => {
    const systemMetrics = getSystemMetrics();
    const cacheMetrics = cache.getMetrics();

    // Query active pool metrics
    const dbMetrics = {
      totalConnections: pool.totalCount,
      idleConnections: pool.idleCount,
      waitingClients: pool.waitingCount,
      maxAllowed: 20,
    };

    return res.status(StatusCodes.OK).json({
      success: true,
      timestamp: new Date().toISOString(),
      data: {
        ...systemMetrics,
        database: dbMetrics,
        cache: cacheMetrics,
      },
    });
  }
);

module.exports = router;
