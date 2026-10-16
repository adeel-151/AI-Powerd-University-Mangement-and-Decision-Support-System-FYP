const Joi = require('joi');

const createComplaintSchema = Joi.object({
  departmentId: Joi.number().integer().positive().allow(null),
  category: Joi.string()
    .valid('academic', 'facilities', 'administrative', 'harassment', 'examination', 'library', 'other')
    .required()
    .messages({
      'any.required': 'Complaint category is required',
    }),
  title: Joi.string().trim().max(200).required().messages({
    'any.required': 'Complaint title is required',
    'string.max': 'Title cannot exceed 200 characters',
  }),
  description: Joi.string().trim().required().messages({
    'any.required': 'Detailed description of the grievance is required',
  }),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
});

const updateComplaintStatusSchema = Joi.object({
  status: Joi.string()
    .valid('open', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected')
    .required()
    .messages({
      'any.required': 'Complaint status is required',
    }),
  assignedTo: Joi.number().integer().positive().allow(null),
  resolutionNotes: Joi.string().trim().allow('', null),
});

const queryComplaintSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string().valid('open', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'),
  category: Joi.string().valid('academic', 'facilities', 'administrative', 'harassment', 'examination', 'library', 'other'),
  priority: Joi.string().valid('low', 'medium', 'high', 'urgent'),
  departmentId: Joi.number().integer().positive(),
  studentId: Joi.number().integer().positive(),
  assignedTo: Joi.number().integer().positive(),
  search: Joi.string().trim().allow(''),
});

module.exports = {
  createComplaintSchema,
  updateComplaintStatusSchema,
  queryComplaintSchema,
};
