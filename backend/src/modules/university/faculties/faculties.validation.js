const Joi = require('joi');

const createFacultySchema = Joi.object({
  name: Joi.string().trim().max(150).required().messages({
    'any.required': 'Faculty name is required',
  }),
  code: Joi.string().trim().max(20).uppercase().required().messages({
    'any.required': 'Faculty code is required (e.g. FCIT)',
  }),
  description: Joi.string().trim().optional().allow(null, ''),
  deanId: Joi.number().integer().positive().optional().allow(null),
});

const updateFacultySchema = Joi.object({
  name: Joi.string().trim().max(150).optional(),
  code: Joi.string().trim().max(20).uppercase().optional(),
  description: Joi.string().trim().optional().allow(null, ''),
  deanId: Joi.number().integer().positive().optional().allow(null),
}).min(1);

module.exports = {
  createFacultySchema,
  updateFacultySchema,
};
