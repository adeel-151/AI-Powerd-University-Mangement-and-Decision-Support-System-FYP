const express = require('express');
const AttendanceController = require('./attendance.controller');
const {
  createAttendanceSessionSchema,
  updateAttendanceSessionSchema,
  submitAttendanceRecordsSchema,
  queryAttendanceSessionSchema,
  queryDailySectionReportSchema,
} = require('./attendance.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List attendance sessions
router.get(
  '/sessions',
  scopeDepartment,
  validateRequest(queryAttendanceSessionSchema, 'query'),
  AttendanceController.listSessions
);

// Printable / Exportable Class Attendance Register Sheet (Admins, Teachers)
router.get(
  '/sessions/:id/sheet',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AttendanceController.getSessionSheet
);

// Get single attendance session with records
router.get('/sessions/:id', AttendanceController.getSessionById);

// Create attendance session (Teachers, Admins)
router.post(
  '/sessions',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  scopeDepartment,
  validateRequest(createAttendanceSessionSchema),
  AttendanceController.createSession
);

// Update attendance session details (Teachers, Admins)
router.put(
  '/sessions/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateAttendanceSessionSchema),
  AttendanceController.updateSession
);

// Delete attendance session (Admins)
router.delete(
  '/sessions/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  AttendanceController.deleteSession
);

// Record / update roll call for session (Teachers, Admins)
router.post(
  '/sessions/:id/records',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(submitAttendanceRecordsSchema),
  AttendanceController.submitRecords
);

// Section-level attendance percentage summary (Admins, Teachers)
router.get(
  '/sections/:sectionId/summary',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AttendanceController.getSectionSummary
);

// Daily Section Combined Multi-Course Attendance Report (Admins, Teachers)
router.get(
  '/sections/:sectionId/daily-report',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(queryDailySectionReportSchema, 'query'),
  AttendanceController.getDailySectionReport
);

// Student attendance summary (Admins, Teachers, and self for Students)
router.get(
  '/students/:studentId/summary',
  AttendanceController.getStudentSummary
);

module.exports = router;
