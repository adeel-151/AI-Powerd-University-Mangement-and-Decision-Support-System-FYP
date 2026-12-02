const express = require('express');
const { StatusCodes } = require('http-status-codes');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const { jobQueueService } = require('../../services/job-queue.service');
const asyncHandler = require('../../utils/async-handler');
const ApiResponse = require('../../utils/api-response');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN));

// GET /api/v1/system/jobs - List recent background jobs
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
    const jobs = await jobQueueService.listRecentJobs(limit);
    return ApiResponse.success(res, jobs, 'Recent background jobs retrieved');
  })
);

// GET /api/v1/system/jobs/:id - Fetch status/progress of a specific background job
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const job = await jobQueueService.getJobById(req.params.id);
    if (!job) {
      return ApiResponse.error(res, 'JOB_NOT_FOUND', 'Background job not found', StatusCodes.NOT_FOUND);
    }
    return ApiResponse.success(res, job, 'Background job details retrieved');
  })
);

module.exports = router;
