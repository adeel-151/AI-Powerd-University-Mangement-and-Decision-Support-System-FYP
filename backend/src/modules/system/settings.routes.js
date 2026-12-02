const express = require('express');
const Joi = require('joi');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { SettingsService } = require('./settings.service');
const { broadcast } = require('../../websocket');

const router = express.Router();

const updateSettingSchema = Joi.object({
  value: Joi.object().required(),
});

router.use(authenticate);

// Authenticated users can read institutional rules (attendance threshold, grading scale)
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [attendanceThreshold, gradingScale, rawSettings] = await Promise.all([
      SettingsService.getAttendanceThreshold(),
      SettingsService.getGradingScale(),
      SettingsService.listAllSettings(),
    ]);

    return ApiResponse.success(
      res,
      {
        attendance_threshold: attendanceThreshold,
        grading_scale: gradingScale,
        records: rawSettings.filter((r) => r.key !== 'feature_flags'),
      },
      'System settings retrieved successfully'
    );
  })
);

// Super Admin updates institutional thresholds & grading rules
router.patch(
  '/:key',
  authorizeRole(ROLES.SUPER_ADMIN),
  validateRequest({ body: updateSettingSchema }),
  asyncHandler(async (req, res) => {
    const updated = await SettingsService.updateSetting(
      req.params.key,
      req.body.value,
      req.user,
      req
    );

    try {
      broadcast('settings_updated', { key: req.params.key, value: updated?.value });
    } catch (_wsErr) {
      // Non-blocking WS emit
    }

    return ApiResponse.success(
      res,
      updated,
      `System setting '${req.params.key}' updated successfully`
    );
  })
);

module.exports = router;
