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
  async: Joi.boolean().optional(),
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

const optimizeTimetableSchema = Joi.object({
  sessionId: Joi.number().integer().positive().optional().allow(null),
  departmentId: Joi.number().integer().positive().optional().allow(null),
  sections: Joi.array().items(
    Joi.object({
      id: Joi.number().integer().required(),
      name: Joi.string().required(),
      course_code: Joi.string().required(),
      course_name: Joi.string().default('Course'),
      teacher_id: Joi.number().integer().required(),
      teacher_name: Joi.string().default('Faculty Member'),
      enrolled_count: Joi.number().integer().min(1).default(30),
      required_sessions_per_week: Joi.number().integer().min(1).max(5).default(2),
    })
  ).required(),
  rooms: Joi.array().items(
    Joi.object({
      id: Joi.number().integer().required(),
      name: Joi.string().required(),
      capacity: Joi.number().integer().min(1).required(),
      building: Joi.string().default('Academic Block'),
    })
  ).required(),
  available_days: Joi.array().items(Joi.string()).default(['monday', 'tuesday', 'wednesday', 'thursday', 'friday']),
  time_slots: Joi.array().items(Joi.string()).default([
    '08:30-10:00',
    '10:15-11:45',
    '12:00-13:30',
    '14:00-15:30',
    '15:45-17:15',
  ]),
});

const analyzeProctoringSchema = Joi.object({
  examId: Joi.number().integer().required(),
  studentId: Joi.number().integer().required(),
  examDurationMinutes: Joi.number().integer().min(1).default(60),
  events: Joi.array().items(
    Joi.object({
      timestamp_offset_seconds: Joi.number().integer().min(0).required(),
      event_type: Joi.string().required(),
      details: Joi.string().allow('', null),
      duration_seconds: Joi.number().integer().min(0).default(0),
    })
  ).required(),
});

const messageFeedbackSchema = Joi.object({
  rating: Joi.number().integer().valid(1, -1).required(),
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
  optimizeTimetableSchema,
  analyzeProctoringSchema,
  messageFeedbackSchema,
};

