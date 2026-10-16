const Joi = require('joi');

const createTeacherSchema = Joi.object({
  userId: Joi.number().integer().positive().required().messages({
    'any.required': 'User ID is required',
    'number.base': 'User ID must be a valid number',
  }),
  employeeId: Joi.string().trim().max(50).required().messages({
    'any.required': 'Employee ID is required',
    'string.max': 'Employee ID cannot exceed 50 characters',
  }),
  departmentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Department ID is required',
    'number.base': 'Department ID must be a valid number',
  }),
  designation: Joi.string().trim().max(100).required().messages({
    'any.required': 'Designation is required',
  }),
  qualification: Joi.string().trim().max(200).allow('', null),
  specialization: Joi.string().trim().max(200).allow('', null),
  joiningDate: Joi.date().iso().default(() => new Date().toISOString().split('T')[0]),
  status: Joi.string().valid('active', 'on_leave', 'resigned', 'retired').default('active'),
});

const updateTeacherSchema = Joi.object({
  departmentId: Joi.number().integer().positive(),
  designation: Joi.string().trim().max(100),
  qualification: Joi.string().trim().max(200).allow('', null),
  specialization: Joi.string().trim().max(200).allow('', null),
  joiningDate: Joi.date().iso(),
  status: Joi.string().valid('active', 'on_leave', 'resigned', 'retired'),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

const queryTeacherSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().allow(''),
  departmentId: Joi.number().integer().positive(),
  designation: Joi.string().trim(),
  status: Joi.string().valid('active', 'on_leave', 'resigned', 'retired'),
});

module.exports = {
  createTeacherSchema,
  updateTeacherSchema,
  queryTeacherSchema,
};
