const express = require('express');
const ProfileController = require('./profile.controller');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');
const {
  updateProfileSchema,
  changePasswordSchema,
  toggle2FASchema,
  notificationPreferencesSchema,
  submitChangeRequestSchema,
  reviewChangeRequestSchema,
} = require('./profile.validation');

const router = express.Router();

router.use(authenticate);

// 1. Get enriched role-based profile & settings
router.get('/me', ProfileController.getProfile);

// 2. Update role-permitted profile info
router.put('/me', validateRequest(updateProfileSchema), ProfileController.updateProfile);

// 3. Secure password update
router.post(
  '/change-password',
  validateRequest(changePasswordSchema),
  ProfileController.changePassword
);

// 4. Toggle 2FA authentication
router.post('/2fa/toggle', validateRequest(toggle2FASchema), ProfileController.toggle2FA);

// 5. Update notification preferences
router.post(
  '/notifications/preferences',
  validateRequest(notificationPreferencesSchema),
  ProfileController.updateNotificationPreferences
);

// 6. Manage active sessions / revoke other devices
router.post('/sessions/revoke-others', ProfileController.revokeOtherSessions);

// 7. Official record change request workflow
router.post(
  '/requests',
  validateRequest(submitChangeRequestSchema),
  ProfileController.submitChangeRequest
);

router.get('/requests', ProfileController.listChangeRequests);

// 8. Review change request (Super Admin & Department Admin only)
router.patch(
  '/requests/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(reviewChangeRequestSchema),
  ProfileController.reviewChangeRequest
);

module.exports = router;
