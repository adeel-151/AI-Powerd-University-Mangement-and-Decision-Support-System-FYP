const Joi = require('joi');

const createStudentSchema = Joi.object({
  userId: Joi.number().integer().positive().required().messages({
    'any.required': 'User ID is required',
    'number.base': 'User ID must be a valid number',
  }),
  rollNumber: Joi.string().trim().max(50).required().messages({
    'any.required': 'Roll number is required',
    'string.max': 'Roll number cannot exceed 50 characters',
  }),
  registrationNo: Joi.string().trim().max(50).required().messages({
    'any.required': 'Registration number is required',
    'string.max': 'Registration number cannot exceed 50 characters',
  }),
  programId: Joi.number().integer().positive().required().messages({
    'any.required': 'Program ID is required',
    'number.base': 'Program ID must be a valid number',
  }),
  currentSemester: Joi.number().integer().min(1).max(12).default(1),
  cgpa: Joi.number().precision(2).min(0.0).max(4.0).default(0.0),
  admissionDate: Joi.date().iso().default(() => new Date().toISOString().split('T')[0]),
  status: Joi.string().valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave').default('active'),
});

const updateStudentSchema = Joi.object({
  programId: Joi.number().integer().positive(),
  currentSemester: Joi.number().integer().min(1).max(12),
  cgpa: Joi.number().precision(2).min(0.0).max(4.0),
  status: Joi.string().valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave'),
  admissionDate: Joi.date().iso(),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

const queryStudentSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().allow(''),
  programId: Joi.number().integer().positive(),
  departmentId: Joi.number().integer().positive(),
  semester: Joi.number().integer().min(1).max(12),
  status: Joi.string().valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave'),
});

module.exports = {
  createStudentSchema,
  updateStudentSchema,
  queryStudentSchema,
};
