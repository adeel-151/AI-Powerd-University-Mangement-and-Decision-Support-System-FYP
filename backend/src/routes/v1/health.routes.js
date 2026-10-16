const express = require('express');
const { query } = require('../../database/pool');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

const router = express.Router();

/**
 * @route   GET /api/v1/health
 * @desc    Comprehensive system and database health check
 * @access  Public
 */
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    let dbStatus = 'healthy';
    let dbLatencyMs = 0;

    try {
      const start = Date.now();
      await query('SELECT 1');
      dbLatencyMs = Date.now() - start;
    } catch {
      dbStatus = 'unhealthy';
    }

    const healthData = {
      status: dbStatus === 'healthy' ? 'operational' : 'degraded',
      services: {
        api: 'healthy',
        database: {
          status: dbStatus,
          latencyMs: dbLatencyMs,
        },
      },
      uptimeSeconds: Math.floor(process.uptime()),
      memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      environment: process.env.NODE_ENV || 'development',
    };

    return ApiResponse.success(res, healthData, 200);
  })
);

module.exports = router;
