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
  difficulty: Joi.string().valid('easy', 'medium', 'hard').default('medium'),
  count: Joi.number().integer().min(1).max(10).default(3),
});

const triageComplaintSchema = Joi.object({
  title: Joi.string().trim().required(),
  description: Joi.string().trim().required(),
});

module.exports = {
  createConversationSchema,
  chatMessageSchema,
  generateQuestionsSchema,
  triageComplaintSchema,
};
