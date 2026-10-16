const express = require('express');
const ResultsController = require('./results.controller');
const {
  createResultSchema,
  bulkResultSchema,
  updateResultSchema,
  queryResultSchema,
} = require('./results.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List results (Students see own only; Teachers & Admins see all)
router.get(
  '/',
  validateRequest(queryResultSchema, 'query'),
  ResultsController.listResults
);

// Statistical summary for an exam (Teachers, Admins)
router.get(
  '/exam/:examId/summary',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  ResultsController.getExamSummary
);

// Exam results history for a student
router.get(
  '/student/:studentId',
  ResultsController.getStudentResults
);

// Get single result record
router.get('/:id', ResultsController.getResultById);

// Record single student exam score (Teachers, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(createResultSchema),
  ResultsController.recordResult
);

// Bulk record student exam scores (Teachers, Admins)
router.post(
  '/bulk',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(bulkResultSchema),
  ResultsController.bulkRecordResults
);

// Update single student exam score (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateResultSchema),
  ResultsController.updateResult
);

module.exports = router;
