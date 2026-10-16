const express = require('express');
const AssignmentsController = require('./assignments.controller');
const {
  createAssignmentSchema,
  updateAssignmentSchema,
  queryAssignmentSchema,
} = require('./assignments.validation');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List assignments (All authenticated users: students, teachers, admins)
router.get(
  '/',
  validateRequest(queryAssignmentSchema, 'query'),
  AssignmentsController.listAssignments
);

// Get single assignment
router.get('/:id', AssignmentsController.getAssignmentById);

// Get submissions for an assignment (Teachers, Admins)
router.get(
  '/:id/submissions',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AssignmentsController.getAssignmentSubmissions
);

// Create assignment (Teachers, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(createAssignmentSchema),
  AssignmentsController.createAssignment
);

// Update assignment (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateAssignmentSchema),
  AssignmentsController.updateAssignment
);

// Delete assignment (Teachers, Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AssignmentsController.deleteAssignment
);

module.exports = router;
