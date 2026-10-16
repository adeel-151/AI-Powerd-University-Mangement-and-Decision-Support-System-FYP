const Joi = require('joi');

const createAssignmentSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
  }),
  teacherId: Joi.number().integer().positive().allow(null),
  title: Joi.string().trim().max(255).required().messages({
    'any.required': 'Assignment title is required',
    'string.max': 'Assignment title cannot exceed 255 characters',
  }),
  description: Joi.string().trim().allow('', null),
  dueDate: Joi.date().iso().required().messages({
    'any.required': 'Due date and time is required',
    'date.format': 'Due date must be a valid ISO 8601 date string',
  }),
  maxMarks: Joi.number().precision(2).positive().default(100.0).messages({
    'number.positive': 'Max marks must be greater than 0',
  }),
  attachmentUrl: Joi.string().uri().allow('', null),
});

const updateAssignmentSchema = Joi.object({
  title: Joi.string().trim().max(255),
  description: Joi.string().trim().allow('', null),
  dueDate: Joi.date().iso(),
  maxMarks: Joi.number().precision(2).positive(),
  attachmentUrl: Joi.string().uri().allow('', null),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

const queryAssignmentSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sectionId: Joi.number().integer().positive(),
  teacherId: Joi.number().integer().positive(),
  courseId: Joi.number().integer().positive(),
  status: Joi.string().valid('active', 'past_due', 'all').default('all'),
  search: Joi.string().trim().allow(''),
});

module.exports = {
  createAssignmentSchema,
  updateAssignmentSchema,
  queryAssignmentSchema,
};
