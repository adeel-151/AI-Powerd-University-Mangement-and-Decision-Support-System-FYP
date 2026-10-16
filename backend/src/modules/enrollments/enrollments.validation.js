const Joi = require('joi');

const createEnrollmentSchema = Joi.object({
  studentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Student ID is required',
    'number.base': 'Student ID must be a valid number',
  }),
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
    'number.base': 'Section ID must be a valid number',
  }),
});

const bulkEnrollSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
  }),
  studentIds: Joi.array()
    .items(Joi.number().integer().positive().required())
    .min(1)
    .max(100)
    .unique()
    .required()
    .messages({
      'any.required': 'studentIds array is required',
      'array.min': 'At least one student ID must be provided',
      'array.max': 'Cannot bulk enroll more than 100 students in a single request',
      'array.unique': 'studentIds must be unique',
    }),
});

const dropEnrollmentSchema = Joi.object({
  reason: Joi.string().trim().max(255).allow('', null),
});

const gradeEnrollmentSchema = Joi.object({
  finalNumericScore: Joi.number().precision(2).min(0).max(100).required().messages({
    'any.required': 'Final numeric score is required',
    'number.min': 'Score must be between 0 and 100',
    'number.max': 'Score must be between 0 and 100',
  }),
  grade: Joi.string().valid('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F', 'I', 'W'),
  gradePoints: Joi.number().precision(2).min(0).max(4.0),
});

const queryEnrollmentSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  studentId: Joi.number().integer().positive(),
  sectionId: Joi.number().integer().positive(),
  courseId: Joi.number().integer().positive(),
  sessionId: Joi.number().integer().positive(),
  status: Joi.string().valid('enrolled', 'dropped', 'completed', 'withdrawn'),
});

module.exports = {
  createEnrollmentSchema,
  bulkEnrollSchema,
  dropEnrollmentSchema,
  gradeEnrollmentSchema,
  queryEnrollmentSchema,
};
