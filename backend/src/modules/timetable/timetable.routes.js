const express = require('express');
const TimetableController = require('./timetable.controller');
const {
  createSlotSchema,
  updateSlotSchema,
  queryTimetableSchema,
  queryWeeklyScheduleSchema,
} = require('./timetable.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Weekly schedule view (All authenticated users: students, teachers, admins)
router.get(
  '/weekly',
  validateRequest(queryWeeklyScheduleSchema, 'query'),
  TimetableController.getWeeklySchedule
);

// List slots with filtering
router.get(
  '/',
  validateRequest(queryTimetableSchema, 'query'),
  TimetableController.listSlots
);

// Get single timetable slot
router.get('/:id', TimetableController.getSlotById);

// Create timetable slot (Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createSlotSchema),
  TimetableController.createSlot
);

// Update timetable slot (Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateSlotSchema),
  TimetableController.updateSlot
);

// Delete timetable slot (Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  TimetableController.deleteSlot
);

module.exports = router;
