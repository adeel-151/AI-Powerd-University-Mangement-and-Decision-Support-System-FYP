const express = require('express');
const StudentsController = require('./students.controller');
const {
  createStudentSchema,
  updateStudentSchema,
  queryStudentSchema,
} = require('./students.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List students (Admins, Teachers)
router.get(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(queryStudentSchema, 'query'),
  StudentsController.listStudents
);

// Self profile for authenticated student
router.get('/me', StudentsController.getCurrentStudent);

// Student academic summary & transcript preview
router.get('/:id/academic-summary', StudentsController.getAcademicSummary);

// Get student by ID
router.get('/:id', StudentsController.getStudentById);

// Create student profile (Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createStudentSchema),
  StudentsController.createStudent
);

// Update student profile (Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateStudentSchema),
  StudentsController.updateStudent
);

module.exports = router;
