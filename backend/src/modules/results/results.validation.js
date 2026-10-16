const Joi = require('joi');

const createResultSchema = Joi.object({
  examId: Joi.number().integer().positive().required().messages({
    'any.required': 'Exam ID is required',
  }),
  studentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Student ID is required',
  }),
  marksObtained: Joi.number().precision(2).min(0).required().messages({
    'any.required': 'Marks obtained is required',
    'number.min': 'Marks obtained cannot be negative',
  }),
  gradeLetter: Joi.string().valid('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'),
  remarks: Joi.string().trim().max(255).allow('', null),
});

const bulkResultSchema = Joi.object({
  examId: Joi.number().integer().positive().required().messages({
    'any.required': 'Exam ID is required',
  }),
  results: Joi.array()
    .items(
      Joi.object({
        studentId: Joi.number().integer().positive().required(),
        marksObtained: Joi.number().precision(2).min(0).required(),
        gradeLetter: Joi.string().valid('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'),
        remarks: Joi.string().trim().max(255).allow('', null),
      })
    )
    .min(1)
    .required()
    .messages({
      'any.required': 'Results array is required',
      'array.min': 'At least one student result must be provided',
    }),
});

const updateResultSchema = Joi.object({
  marksObtained: Joi.number().precision(2).min(0),
  gradeLetter: Joi.string().valid('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F'),
  remarks: Joi.string().trim().max(255).allow('', null),
}).min(1);

const queryResultSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  examId: Joi.number().integer().positive(),
  studentId: Joi.number().integer().positive(),
  sectionId: Joi.number().integer().positive(),
});

module.exports = {
  createResultSchema,
  bulkResultSchema,
  updateResultSchema,
  queryResultSchema,
};
