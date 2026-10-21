const express = require('express');
const EnrollmentsController = require('./enrollments.controller');
const {
  createEnrollmentSchema,
  bulkEnrollSchema,
  dropEnrollmentSchema,
  gradeEnrollmentSchema,
  queryEnrollmentSchema,
} = require('./enrollments.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List enrollments (filtered for student, full for admins/teachers)
router.get('/', scopeDepartment, validateRequest(queryEnrollmentSchema, 'query'), EnrollmentsController.listEnrollments);

// Get single enrollment by ID
router.get('/:id', EnrollmentsController.getEnrollmentById);

// Register single student into section (Admins, Students)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  scopeDepartment,
  validateRequest(createEnrollmentSchema),
  EnrollmentsController.enrollStudent
);

// Bulk enroll students into section (Admins only)
router.post(
  '/bulk',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(bulkEnrollSchema),
  EnrollmentsController.bulkEnrollStudents
);

// Drop course enrollment (Admins, Students)
router.patch(
  '/:id/drop',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  validateRequest(dropEnrollmentSchema),
  EnrollmentsController.dropEnrollment
);

// Grade enrollment (Teachers, Admins)
router.patch(
  '/:id/grade',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(gradeEnrollmentSchema),
  EnrollmentsController.gradeEnrollment
);

module.exports = router;
