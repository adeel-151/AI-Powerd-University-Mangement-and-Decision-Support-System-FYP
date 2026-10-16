const Joi = require('joi');

const createAcademicSessionSchema = Joi.object({
  name: Joi.string().trim().max(100).required().messages({
    'any.required': 'Session name is required (e.g. Fall 2026)',
  }),
  code: Joi.string().trim().max(30).uppercase().required().messages({
    'any.required': 'Session code is required (e.g. F26)',
  }),
  startDate: Joi.date().iso().required().messages({
    'any.required': 'Start date is required',
  }),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required().messages({
    'date.greater': 'End date must be chronologically after start date',
    'any.required': 'End date is required',
  }),
  isActive: Joi.boolean().default(false),
});

const updateAcademicSessionSchema = Joi.object({
  name: Joi.string().trim().max(100).optional(),
  code: Joi.string().trim().max(30).uppercase().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

module.exports = {
  createAcademicSessionSchema,
  updateAcademicSessionSchema,
};
