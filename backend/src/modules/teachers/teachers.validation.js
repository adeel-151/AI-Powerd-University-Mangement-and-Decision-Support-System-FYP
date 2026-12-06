const Joi = require('joi');

const createTeacherSchema = Joi.object({
  userId: Joi.number().integer().positive().messages({
    'number.base': 'User ID must be a valid number',
  }),
  email: Joi.string().trim().email(),
  password: Joi.string().min(8).max(128).allow('', null),
  firstName: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .when('userId', { is: Joi.exist(), then: Joi.optional(), otherwise: Joi.required() }),
  lastName: Joi.string()
    .trim()
    .min(2)
    .max(100)
    .when('userId', { is: Joi.exist(), then: Joi.optional(), otherwise: Joi.required() }),
  phoneNumber: Joi.string().trim().max(30).allow('', null),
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
})
  .or('userId', 'email')
  .messages({
    'object.missing': 'Either User ID or Email with faculty name is required',
  });

const updateTeacherSchema = Joi.object({
  firstName: Joi.string().trim().max(100),
  lastName: Joi.string().trim().max(100),
  phoneNumber: Joi.string().trim().max(30).allow('', null),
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

const bulkValidateTeacherSchema = Joi.object({
  rows: Joi.array().items(Joi.object().unknown(true)).min(1).required().messages({
    'any.required': 'Dataset rows array is required',
    'array.min': 'At least one faculty row must be provided for pre-validation',
  }),
});

const bulkImportTeacherSchema = Joi.object({
  teachers: Joi.array().items(Joi.object().unknown(true)).min(1).required().messages({
    'any.required': 'Validated teachers array is required',
    'array.min': 'At least one validated teacher must be provided to commit',
  }),
});

const bulkTeacherStatusSchema = Joi.object({
  teacherIds: Joi.array().items(Joi.number().integer().positive()).min(1).required().messages({
    'any.required': 'Teacher IDs array is required',
    'array.min': 'At least one teacher ID must be selected',
  }),
  status: Joi.string().valid('active', 'on_leave', 'resigned', 'retired').required().messages({
    'any.required': 'Target status is required',
  }),
});

const allocateSectionSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required for allocation',
  }),
});

const resetTeacherPasswordSchema = Joi.object({
  newPassword: Joi.string().min(8).max(128).allow('', null),
  autoGenerate: Joi.boolean().default(false),
});

module.exports = {
  createTeacherSchema,
  updateTeacherSchema,
  queryTeacherSchema,
  bulkValidateTeacherSchema,
  bulkImportTeacherSchema,
  bulkTeacherStatusSchema,
  allocateSectionSchema,
  resetTeacherPasswordSchema,
};

