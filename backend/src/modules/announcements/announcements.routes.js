const express = require('express');
const AnnouncementsController = require('./announcements.controller');
const {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  queryAnnouncementSchema,
} = require('./announcements.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List announcements (All authenticated users)
router.get(
  '/',
  validateRequest(queryAnnouncementSchema, 'query'),
  AnnouncementsController.listAnnouncements
);

// Get single announcement
router.get('/:id', AnnouncementsController.getAnnouncementById);

// Publish announcement (Teachers, Department Admins, Super Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(createAnnouncementSchema),
  AnnouncementsController.createAnnouncement
);

// Update announcement (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateAnnouncementSchema),
  AnnouncementsController.updateAnnouncement
);

// Delete announcement (Teachers, Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AnnouncementsController.deleteAnnouncement
);

module.exports = router;
