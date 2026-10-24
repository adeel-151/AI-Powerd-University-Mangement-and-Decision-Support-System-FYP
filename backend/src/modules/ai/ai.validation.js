const Joi = require('joi');

const createConversationSchema = Joi.object({
  title: Joi.string().trim().max(255).default('New Conversation'),
  modelName: Joi.string().trim().max(100).default('gpt-4o-mini'),
});

const chatMessageSchema = Joi.object({
  conversationId: Joi.number().integer().positive().allow(null),
  message: Joi.string().trim().required().messages({
    'any.required': 'Message prompt is required',
  }),
});

const generateQuestionsSchema = Joi.object({
  courseId: Joi.number().integer().positive().required().messages({
    'any.required': 'Course ID is required',
  }),
  topic: Joi.string().trim().required().messages({
    'any.required': 'Topic or curriculum objective is required',
  }),
  bloomLevel: Joi.string()
    .valid('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create')
    .default('Understand'),
  difficulty: Joi.string().valid('easy', 'medium', 'hard', 'mixed').default('medium'),
  count: Joi.number().integer().min(1).max(50).default(5),
  marksPerMcq: Joi.number().valid(1, 2, 5).default(1),
  language: Joi.string().valid('english', 'urdu', 'bilingual').default('english'),
  assessmentType: Joi.string().valid('quiz', 'assignment').default('quiz'),
});

const triageComplaintSchema = Joi.object({
  title: Joi.string().trim().required(),
  description: Joi.string().trim().required(),
});

const recalculateRisksSchema = Joi.object({
  departmentId: Joi.number().integer().positive().optional().allow(null),
  sessionId: Joi.number().integer().positive().optional().allow(null),
  sectionId: Joi.number().integer().positive().optional().allow(null),
  limit: Joi.number().integer().min(1).max(500).default(100),
});

const toggleRiskFlagSchema = Joi.object({
  isFlagged: Joi.boolean().required(),
  notes: Joi.string().trim().max(500).optional().allow('', null),
});

const sendRiskWarningSchema = Joi.object({
  riskAssessmentId: Joi.number().integer().positive().required(),
  customMessage: Joi.string().trim().max(1000).optional().allow('', null),
});

const queryRiskAssessmentsSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(200).default(50),
  departmentId: Joi.number().integer().positive(),
  sessionId: Joi.number().integer().positive(),
  sectionId: Joi.number().integer().positive(),
  riskBand: Joi.string().valid('all', 'low', 'moderate', 'high').default('all'),
  isFlagged: Joi.alternatives().try(Joi.boolean(), Joi.string().valid('true', 'false', '')),
  searchQuery: Joi.string().trim().max(100).allow(''),
  q: Joi.string().trim().max(100).allow(''),
});

module.exports = {
  createConversationSchema,
  chatMessageSchema,
  generateQuestionsSchema,
  triageComplaintSchema,
  recalculateRisksSchema,
  toggleRiskFlagSchema,
  sendRiskWarningSchema,
  queryRiskAssessmentsSchema,
};

