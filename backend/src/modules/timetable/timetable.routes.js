const express = require('express');
const TimetableController = require('./timetable.controller');
const {
  createSlotSchema,
  updateSlotSchema,
  queryTimetableSchema,
  queryWeeklyScheduleSchema,
  checkCollisionSchema,
  autoGenerateTimetableSchema,
  approveTimetableSchema,
} = require('./timetable.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Pre-flight collision checker (Admins & Teachers)
router.post(
  '/check-collision',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(checkCollisionSchema),
  TimetableController.checkCollision
);

// Auto-generate conflict-free timetable slots (Admins) + Sec. 10.2 /generate alias
router.post(
  '/auto-generate',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(autoGenerateTimetableSchema),
  TimetableController.autoGenerateTimetable
);
router.post(
  '/generate',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(autoGenerateTimetableSchema),
  TimetableController.autoGenerateTimetable
);

// Approve / publish drafted timetable slots (Admins)
router.post(
  '/approve',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(approveTimetableSchema),
  TimetableController.approveTimetable
);

// Weekly schedule view (All authenticated users: students, teachers, admins)
router.get(
  '/weekly',
  scopeDepartment,
  validateRequest(queryWeeklyScheduleSchema, 'query'),
  TimetableController.getWeeklySchedule
);

// List slots with filtering
router.get(
  '/',
  scopeDepartment,
  validateRequest(queryTimetableSchema, 'query'),
  TimetableController.listSlots
);

// Get single timetable slot
router.get('/:id', TimetableController.getSlotById);

// Create timetable slot (Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(createSlotSchema),
  TimetableController.createSlot
);

// Update timetable slot (Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(updateSlotSchema),
  TimetableController.updateSlot
);

// Delete timetable slot (Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  TimetableController.deleteSlot
);

module.exports = router;
