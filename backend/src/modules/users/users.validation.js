const Joi = require('joi');
const { ROLES } = require('../../constants/roles');

const allowedRoleValues = Object.values(ROLES);

const createUserSchema = Joi.object({
  email: Joi.string().email().required().messages({
    'string.email': 'Valid institutional email is required',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(8).required().messages({
    'string.min': 'Password must be at least 8 characters long',
    'any.required': 'Password is required',
  }),
  firstName: Joi.string().trim().max(100).required().messages({
    'any.required': 'First name is required',
  }),
  lastName: Joi.string().trim().max(100).required().messages({
    'any.required': 'Last name is required',
  }),
  phoneNumber: Joi.string().trim().max(30).optional().allow(null, ''),
  departmentId: Joi.number().integer().positive().optional().allow(null),
  roles: Joi.array().items(Joi.string().valid(...allowedRoleValues)).default([ROLES.STUDENT]),
});

const updateUserSchema = Joi.object({
  firstName: Joi.string().trim().max(100).optional(),
  lastName: Joi.string().trim().max(100).optional(),
  phoneNumber: Joi.string().trim().max(30).optional().allow(null, ''),
  avatarUrl: Joi.string().uri().optional().allow(null, ''),
  departmentId: Joi.number().integer().positive().optional().allow(null),
  isActive: Joi.boolean().optional(),
}).min(1);

const assignRolesSchema = Joi.object({
  departmentId: Joi.number().integer().positive().optional().allow(null),
  roles: Joi.array().items(Joi.string().valid(...allowedRoleValues)).min(1).required().messages({
    'array.min': 'At least one valid role must be specified',
    'any.required': 'Roles array is required',
  }),
});

const listUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  role: Joi.string().valid(...allowedRoleValues).optional(),
  search: Joi.string().trim().max(100).optional(),
  isActive: Joi.boolean().optional(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  assignRolesSchema,
  listUsersQuerySchema,
};
