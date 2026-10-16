const Joi = require('joi');

const createQuestionSchema = Joi.object({
  courseId: Joi.number().integer().positive().required().messages({
    'any.required': 'Course ID is required',
  }),
  creatorId: Joi.number().integer().positive().allow(null),
  questionText: Joi.string().trim().required().messages({
    'any.required': 'Question text is required',
  }),
  questionType: Joi.string()
    .valid('mcq', 'short_answer', 'essay', 'true_false', 'code')
    .default('mcq'),
  bloomTaxonomyLevel: Joi.string()
    .valid('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create')
    .default('Remember'),
  difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
  options: Joi.alternatives().try(
    Joi.array().items(Joi.string().trim()),
    Joi.object()
  ).allow(null),
  correctAnswer: Joi.string().trim().allow('', null),
  explanation: Joi.string().trim().allow('', null),
  isAiGenerated: Joi.boolean().default(false),
  approvalStatus: Joi.string()
    .valid('draft', 'pending_review', 'approved', 'rejected')
    .default('approved'),
});

const updateQuestionSchema = Joi.object({
  questionText: Joi.string().trim(),
  questionType: Joi.string().valid('mcq', 'short_answer', 'essay', 'true_false', 'code'),
  bloomTaxonomyLevel: Joi.string().valid('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'),
  difficulty: Joi.string().valid('easy', 'medium', 'hard'),
  options: Joi.alternatives().try(
    Joi.array().items(Joi.string().trim()),
    Joi.object()
  ).allow(null),
  correctAnswer: Joi.string().trim().allow('', null),
  explanation: Joi.string().trim().allow('', null),
  approvalStatus: Joi.string().valid('draft', 'pending_review', 'approved', 'rejected'),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

const approveQuestionSchema = Joi.object({
  approvalStatus: Joi.string().valid('approved', 'rejected', 'pending_review').required(),
  reviewNotes: Joi.string().trim().max(500).allow('', null),
});

const queryQuestionSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  courseId: Joi.number().integer().positive(),
  bloomTaxonomyLevel: Joi.string().valid('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'),
  difficulty: Joi.string().valid('easy', 'medium', 'hard'),
  questionType: Joi.string().valid('mcq', 'short_answer', 'essay', 'true_false', 'code'),
  approvalStatus: Joi.string().valid('draft', 'pending_review', 'approved', 'rejected'),
  isAiGenerated: Joi.boolean(),
  search: Joi.string().trim().allow(''),
});

module.exports = {
  createQuestionSchema,
  updateQuestionSchema,
  approveQuestionSchema,
  queryQuestionSchema,
};
