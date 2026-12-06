const express = require('express');
const AssessmentsController = require('./assessments.controller');
const {
  createAssessmentSchema,
  updateAssessmentSchema,
  saveAttemptAnswersSchema,
  submitAttemptAnswersSchema,
  updateGradebookWeightsSchema,
  queryAssessmentsSchema,
  recordViolationSchema,
  overrideAntiCheatSchema,
  submitAssignmentSchema,
} = require('./assessments.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List assessments (Teachers, Admins, Students)
router.get(
  '/',
  scopeDepartment,
  validateRequest(queryAssessmentsSchema, 'query'),
  AssessmentsController.listAssessments
);

// Gradebook Matrix & Struggles for Course Section (Teachers, Admins)
router.get(
  '/sections/:sectionId/gradebook',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AssessmentsController.getSectionGradebook
);

// Update Gradebook Category Weights (Teachers, Admins)
router.put(
  '/sections/:sectionId/gradebook/weights',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateGradebookWeightsSchema),
  AssessmentsController.updateGradebookWeights
);

// Get attempt results (Student self, or Teacher)
router.get(
  '/attempts/:attemptId/result',
  AssessmentsController.getAttemptResults
);

// Get single assessment details
router.get('/:id', AssessmentsController.getAssessmentById);

// Create assessment (Teachers, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  scopeDepartment,
  validateRequest(createAssessmentSchema),
  AssessmentsController.createAssessment
);

// Update assessment (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateAssessmentSchema),
  AssessmentsController.updateAssessment
);

// Delete assessment (Teachers, Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AssessmentsController.deleteAssessment
);

// Teacher View Submissions & Grading Telemetry
router.get(
  '/:id/submissions',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AssessmentsController.getSubmissionsOverview
);

// Student Attempt Online Quiz Engine
router.post(
  '/:id/attempt/start',
  authorizeRole(ROLES.STUDENT),
  AssessmentsController.startAttempt
);

// Student Autosave Quiz Answers
router.post(
  '/:id/attempt/save',
  authorizeRole(ROLES.STUDENT),
  validateRequest(saveAttemptAnswersSchema),
  AssessmentsController.saveAttemptAnswers
);

// Student Submit Quiz (Triggers Automatic MCQ Grading)
router.post(
  '/:id/attempt/submit',
  authorizeRole(ROLES.STUDENT),
  validateRequest(submitAttemptAnswersSchema),
  AssessmentsController.submitAttempt
);

// ==========================================
// Anti-Cheat & Real-Time Proctoring Routes
// ==========================================

// Log Real-time Violation (Student or System)
router.post(
  '/attempts/:attemptId/violations',
  validateRequest(recordViolationSchema),
  AssessmentsController.recordViolation
);

// Get Anti-Cheat Forensic Audit Records (Teachers & Admins)
router.get(
  '/:id/anti-cheat',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  AssessmentsController.getAssessmentAntiCheatRecords
);

// Override or Pardon Anti-Cheat Flag (Teachers & Admins)
router.post(
  '/attempts/:attemptId/override-flag',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(overrideAntiCheatSchema),
  AssessmentsController.overrideAntiCheat
);

router.post(
  '/:id/submit-assignment',
  authorizeRole(ROLES.STUDENT),
  validateRequest(submitAssignmentSchema),
  AssessmentsController.submitAssignment
);

module.exports = router;
