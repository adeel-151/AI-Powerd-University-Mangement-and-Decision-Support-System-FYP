const Joi = require('joi');

const degreeLevels = ['Undergraduate', 'Graduate', 'Postgraduate', 'Doctorate', 'Diploma'];

const createProgramSchema = Joi.object({
  departmentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Department ID is required',
  }),
  name: Joi.string().trim().max(150).required().messages({
    'any.required': 'Program name is required (e.g. BS Computer Science)',
  }),
  code: Joi.string().trim().max(30).uppercase().required().messages({
    'any.required': 'Program code is required (e.g. BSCS)',
  }),
  degreeLevel: Joi.string().valid(...degreeLevels).required().messages({
    'any.required': 'Degree level is required',
  }),
  totalSemesters: Joi.number().integer().min(1).max(12).default(8),
  totalCreditHours: Joi.number().integer().min(1).required().messages({
    'any.required': 'Total credit hours requirement is required',
  }),
});

const updateProgramSchema = Joi.object({
  departmentId: Joi.number().integer().positive().optional(),
  name: Joi.string().trim().max(150).optional(),
  code: Joi.string().trim().max(30).uppercase().optional(),
  degreeLevel: Joi.string().valid(...degreeLevels).optional(),
  totalSemesters: Joi.number().integer().min(1).max(12).optional(),
  totalCreditHours: Joi.number().integer().min(1).optional(),
}).min(1);

const listProgramsQuerySchema = Joi.object({
  departmentId: Joi.number().integer().positive().optional(),
  degreeLevel: Joi.string().valid(...degreeLevels).optional(),
});

module.exports = {
  createProgramSchema,
  updateProgramSchema,
  listProgramsQuerySchema,
};
