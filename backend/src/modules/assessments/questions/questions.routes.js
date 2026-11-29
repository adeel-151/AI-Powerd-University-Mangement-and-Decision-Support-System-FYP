const express = require('express');
const QuestionsController = require('./questions.controller');
const {
  createQuestionSchema,
  updateQuestionSchema,
  approveQuestionSchema,
  queryQuestionSchema,
} = require('./questions.validation');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List question bank items (Teachers, Admins)
router.get(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(queryQuestionSchema, 'query'),
  QuestionsController.listQuestions
);

// Get single question item
router.get(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  QuestionsController.getQuestionById
);

// Add question item to bank (Teachers, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(createQuestionSchema),
  QuestionsController.createQuestion
);

// Update question item (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateQuestionSchema),
  QuestionsController.updateQuestion
);

// Approve / reject question item (Teachers on own drafts & Admins)
router.patch(
  '/:id/approve',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(approveQuestionSchema),
  QuestionsController.approveQuestion
);

// Delete question item (Teachers, Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  QuestionsController.deleteQuestion
);

module.exports = router;
