const Joi = require('joi');

const createDepartmentSchema = Joi.object({
  facultyId: Joi.number().integer().positive().required().messages({
    'any.required': 'Faculty ID is required',
  }),
  name: Joi.string().trim().max(150).required().messages({
    'any.required': 'Department name is required',
  }),
  code: Joi.string().trim().max(20).uppercase().required().messages({
    'any.required': 'Department code is required (e.g. CS)',
  }),
  headOfDepartmentId: Joi.number().integer().positive().optional().allow(null),
  officeLocation: Joi.string().trim().max(100).optional().allow(null, ''),
  contactEmail: Joi.string().email().optional().allow(null, ''),
});

const updateDepartmentSchema = Joi.object({
  facultyId: Joi.number().integer().positive().optional(),
  name: Joi.string().trim().max(150).optional(),
  code: Joi.string().trim().max(20).uppercase().optional(),
  headOfDepartmentId: Joi.number().integer().positive().optional().allow(null),
  officeLocation: Joi.string().trim().max(100).optional().allow(null, ''),
  contactEmail: Joi.string().email().optional().allow(null, ''),
}).min(1);

const listDepartmentsQuerySchema = Joi.object({
  facultyId: Joi.number().integer().positive().optional(),
});

module.exports = {
  createDepartmentSchema,
  updateDepartmentSchema,
  listDepartmentsQuerySchema,
};
