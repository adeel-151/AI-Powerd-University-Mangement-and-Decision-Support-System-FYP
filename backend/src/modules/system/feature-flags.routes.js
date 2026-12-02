const express = require('express');
const { StatusCodes } = require('http-status-codes');
const { featureFlagService } = require('../../services/feature-flag.service');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const AuditService = require('../../services/audit.service');
const { broadcast } = require('../../websocket');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

const router = express.Router();

// Public / Authenticated read of available feature flags (frontend needs this to render UI)
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const flags = featureFlagService.getAllFlags();
    return ApiResponse.success(res, flags, 'Feature flags retrieved');
  })
);

router.get(
  '/:key',
  asyncHandler(async (req, res) => {
    const flag = featureFlagService.getFlag(req.params.key);
    if (!flag) {
      return ApiResponse.error(
        res,
        'FLAG_NOT_FOUND',
        `Feature flag '${req.params.key}' does not exist.`,
        StatusCodes.NOT_FOUND
      );
    }
    return ApiResponse.success(res, flag, 'Feature flag retrieved');
  })
);

// Update feature flag (Super Admin only)
router.patch(
  '/:key',
  authenticate,
  authorizeRole(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { key } = req.params;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return ApiResponse.error(
        res,
        'INVALID_INPUT',
        "Request body must contain 'enabled' as a boolean.",
        StatusCodes.BAD_REQUEST
      );
    }

    const previous = featureFlagService.getFlag(key);
    const updated = await featureFlagService.setFlag(
      key,
      enabled,
      req.user ? req.user.email : 'admin'
    );

    // Audit log this administrative decision
    await AuditService.log({
      actorId: req.user ? req.user.id : null,
      action: 'FEATURE_FLAG_TOGGLE',
      entityName: 'system_feature_flags',
      entityId: key,
      oldValues: previous,
      newValues: updated,
      req,
    });

    try {
      broadcast('feature_flag_updated', updated);
    } catch (_wsErr) {
      // Non-blocking WS emit
    }

    return ApiResponse.success(
      res,
      updated,
      `Feature flag '${key}' set to ${enabled ? 'ENABLED' : 'DISABLED'}.`
    );
  })
);

module.exports = router;
