const express = require('express');
const AiController = require('./ai.controller');
const {
  chatMessageSchema,
  generateQuestionsSchema,
  triageComplaintSchema,
} = require('./ai.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { requireFeatureFlag } = require('../../middleware/feature-flag');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);
router.use(requireFeatureFlag('ai_decision_support'));

// List user's AI conversations
router.get('/conversations', AiController.listConversations);

// Get message thread for conversation
router.get('/conversations/:id/messages', AiController.getConversationMessages);

// Chat with AI Copilot (All authenticated users: students, teachers, admins)
router.post(
  '/chat',
  validateRequest(chatMessageSchema),
  AiController.chatWithCopilot
);

// AI Question Generator for Bloom's taxonomy & courses (Teachers, Admins)
router.post(
  '/generate-questions',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(generateQuestionsSchema),
  AiController.generateQuestions
);

// Automated complaint sentiment & urgency classification
router.post(
  '/triage-complaint',
  validateRequest(triageComplaintSchema),
  AiController.triageComplaint
);

// Student Early Warning Risk Intelligence (Admins, Teachers)
router.get(
  '/risk-assessments',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  scopeDepartment,
  AiController.listRiskAssessments
);

module.exports = router;
