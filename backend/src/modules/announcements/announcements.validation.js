const Joi = require('joi');

const createAnnouncementSchema = Joi.object({
  targetAudience: Joi.string()
    .valid('all', 'students', 'teachers', 'department', 'program', 'section')
    .default('all'),
  targetId: Joi.number().integer().positive().allow(null),
  title: Joi.string().trim().max(255).required().messages({
    'any.required': 'Announcement title is required',
  }),
  content: Joi.string().trim().required().messages({
    'any.required': 'Announcement content is required',
  }),
  priority: Joi.string().valid('low', 'standard', 'high', 'urgent').default('standard'),
  isPublished: Joi.boolean().default(true),
  expiresAt: Joi.date().iso().allow(null),
});

const updateAnnouncementSchema = Joi.object({
  targetAudience: Joi.string().valid('all', 'students', 'teachers', 'department', 'program', 'section'),
  targetId: Joi.number().integer().positive().allow(null),
  title: Joi.string().trim().max(255),
  content: Joi.string().trim(),
  priority: Joi.string().valid('low', 'standard', 'high', 'urgent'),
  isPublished: Joi.boolean(),
  expiresAt: Joi.date().iso().allow(null),
}).min(1);

const queryAnnouncementSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  targetAudience: Joi.string().valid('all', 'students', 'teachers', 'department', 'program', 'section'),
  priority: Joi.string().valid('low', 'standard', 'high', 'urgent'),
  search: Joi.string().trim().allow(''),
});

module.exports = {
  createAnnouncementSchema,
  updateAnnouncementSchema,
  queryAnnouncementSchema,
};
