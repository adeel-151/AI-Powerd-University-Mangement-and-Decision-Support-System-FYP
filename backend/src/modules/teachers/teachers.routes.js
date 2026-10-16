const express = require('express');
const TeachersController = require('./teachers.controller');
const {
  createTeacherSchema,
  updateTeacherSchema,
  queryTeacherSchema,
} = require('./teachers.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Faculty directory search & filter (All authenticated users)
router.get('/', validateRequest(queryTeacherSchema, 'query'), TeachersController.listTeachers);

// Self faculty profile for authenticated teacher
router.get('/me', TeachersController.getCurrentTeacher);

// Get assigned sections for a teacher
router.get('/:id/sections', TeachersController.getAssignedSections);

// Get teacher by ID
router.get('/:id', TeachersController.getTeacherById);

// Create teacher profile (Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createTeacherSchema),
  TeachersController.createTeacher
);

// Update teacher profile (Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateTeacherSchema),
  TeachersController.updateTeacher
);

module.exports = router;
