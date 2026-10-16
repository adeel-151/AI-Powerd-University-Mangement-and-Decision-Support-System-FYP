const express = require('express');
const { StatusCodes } = require('http-status-codes');
const { featureFlagService } = require('../../services/feature-flag.service');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const AuditService = require('../../services/audit.service');

const router = express.Router();

// Public / Authenticated read of available feature flags (frontend needs this to render UI)
router.get('/', (_req, res) => {
  const flags = featureFlagService.getAllFlags();
  return res.status(StatusCodes.OK).json({
    success: true,
    data: flags,
  });
});

router.get('/:key', (req, res) => {
  const flag = featureFlagService.getFlag(req.params.key);
  if (!flag) {
    return res.status(StatusCodes.NOT_FOUND).json({
      success: false,
      errorCode: 'FLAG_NOT_FOUND',
      message: `Feature flag '${req.params.key}' does not exist.`,
    });
  }
  return res.status(StatusCodes.OK).json({
    success: true,
    data: flag,
  });
});

// Update feature flag (Super Admin only)
router.patch(
  '/:key',
  authenticate,
  authorizeRole(ROLES.SUPER_ADMIN),
  async (req, res) => {
    const { key } = req.params;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        errorCode: 'INVALID_INPUT',
        message: "Request body must contain 'enabled' as a boolean.",
      });
    }

    const previous = featureFlagService.getFlag(key);
    const updated = featureFlagService.setFlag(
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

    return res.status(StatusCodes.OK).json({
      success: true,
      message: `Feature flag '${key}' set to ${enabled ? 'ENABLED' : 'DISABLED'}.`,
      data: updated,
    });
  }
);

module.exports = router;
