const express = require('express');
const AiController = require('./ai.controller');
const {
  chatMessageSchema,
  generateQuestionsSchema,
  triageComplaintSchema,
  recalculateRisksSchema,
  toggleRiskFlagSchema,
  sendRiskWarningSchema,
  queryRiskAssessmentsSchema,
  optimizeTimetableSchema,
  analyzeProctoringSchema,
  messageFeedbackSchema,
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
router.post(
  '/chat/stream',
  validateRequest(chatMessageSchema),
  AiController.streamChatWithCopilot
);

// AI Question Generator for Bloom's taxonomy & courses (Teachers, Admins)
router.post(
  '/generate-questions',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(generateQuestionsSchema),
  AiController.generateQuestions
);
router.post(
  '/question-draft',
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
router.post(
  '/classify-complaint',
  validateRequest(triageComplaintSchema),
  AiController.triageComplaint
);

// Executive Risk Telemetry Summary (Admins, Teachers)
router.get(
  '/risk/telemetry',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  scopeDepartment,
  validateRequest(queryRiskAssessmentsSchema, 'query'),
  AiController.getRiskTelemetry
);

// Run Dynamic Risk Recalculation Engine (Admins)
router.post(
  '/risk/recalculate',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(recalculateRisksSchema),
  AiController.recalculateRisks
);

// Toggle Student Risk Flag & Counseling Notes (Admins, Teachers)
router.patch(
  '/risk/:id/flag',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(toggleRiskFlagSchema),
  AiController.toggleRiskFlag
);

// Dispatch Official Low-Attendance Warning Notice (Admins, Teachers)
router.post(
  '/risk/send-warning',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(sendRiskWarningSchema),
  AiController.sendRiskWarning
);

// Student Early Warning Risk Intelligence Roster (Admins, Teachers)
router.get(
  '/risk-assessments',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  scopeDepartment,
  validateRequest(queryRiskAssessmentsSchema, 'query'),
  AiController.listRiskAssessments
);

// AI Timetable Optimization & Scheduling Assistant (Admins)
router.post(
  '/timetable/optimize',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(optimizeTimetableSchema),
  AiController.optimizeTimetable
);

// Online Examination Anti-Cheat Proctoring Evaluation (Teachers, Admins)
router.post(
  '/exams/proctoring-score',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(analyzeProctoringSchema),
  AiController.analyzeProctoringTelemetry
);

// Thumbs up / down feedback rating on AI assistant message (Authenticated owner or admin)
router.post(
  '/messages/:id/feedback',
  validateRequest(messageFeedbackSchema),
  AiController.submitMessageFeedback
);

// AI Observability, Token/Cost Telemetry & Fallback Rate (Admins)
router.get(
  '/metrics',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  AiController.getGovernanceMetrics
);

// Offline AI Evaluation Benchmark Metrics (Admins)
router.get(
  '/evaluation',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  AiController.getEvaluationReport
);

module.exports = router;

