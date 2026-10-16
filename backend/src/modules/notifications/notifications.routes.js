const express = require('express');
const NotificationsController = require('./notifications.controller');
const {
  createNotificationSchema,
  queryNotificationSchema,
} = require('./notifications.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List notifications for authenticated user
router.get(
  '/',
  validateRequest(queryNotificationSchema, 'query'),
  NotificationsController.listNotifications
);

// Mark all as read
router.patch('/read-all', NotificationsController.markAllAsRead);

// Mark single notification as read
router.patch('/:id/read', NotificationsController.markAsRead);

// Dispatch notification (Admins only)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createNotificationSchema),
  NotificationsController.sendNotification
);

module.exports = router;
