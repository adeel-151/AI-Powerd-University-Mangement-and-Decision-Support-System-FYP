const Joi = require('joi');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;

const createExamSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
  }),
  examType: Joi.string()
    .valid('midterm', 'final', 'quiz', 'lab_exam')
    .required()
    .messages({
      'any.required': 'Exam type is required',
    }),
  title: Joi.string().trim().max(150).required().messages({
    'any.required': 'Exam title is required',
  }),
  examDate: Joi.date().iso().required().messages({
    'any.required': 'Exam date is required',
  }),
  startTime: Joi.string().pattern(timeRegex).required().messages({
    'any.required': 'Start time is required',
    'string.pattern.base': 'Start time must be in HH:MM or HH:MM:SS format',
  }),
  endTime: Joi.string().pattern(timeRegex).required().messages({
    'any.required': 'End time is required',
    'string.pattern.base': 'End time must be in HH:MM or HH:MM:SS format',
  }),
  roomId: Joi.number().integer().positive().allow(null),
  totalMarks: Joi.number().precision(2).positive().default(100.0),
  weightagePercent: Joi.number().precision(2).min(0).max(100).default(20.0),
  isPublished: Joi.boolean().default(false),
});

const updateExamSchema = Joi.object({
  examType: Joi.string().valid('midterm', 'final', 'quiz', 'lab_exam'),
  title: Joi.string().trim().max(150),
  examDate: Joi.date().iso(),
  startTime: Joi.string().pattern(timeRegex),
  endTime: Joi.string().pattern(timeRegex),
  roomId: Joi.number().integer().positive().allow(null),
  totalMarks: Joi.number().precision(2).positive(),
  weightagePercent: Joi.number().precision(2).min(0).max(100),
  isPublished: Joi.boolean(),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

const queryExamSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sectionId: Joi.number().integer().positive(),
  courseId: Joi.number().integer().positive(),
  sessionId: Joi.number().integer().positive(),
  departmentId: Joi.number().integer().positive(),
  examType: Joi.string().valid('midterm', 'final', 'quiz', 'lab_exam'),
  isPublished: Joi.boolean(),
  search: Joi.string().trim().allow(''),
});

const conflictCheckSchema = Joi.object({
  roomId: Joi.number().integer().positive().allow(null),
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required for conflict check',
  }),
  examDate: Joi.date().iso().required().messages({
    'any.required': 'Exam date is required for conflict check',
  }),
  startTime: Joi.string().pattern(timeRegex).required().messages({
    'any.required': 'Start time is required',
    'string.pattern.base': 'Start time must be in HH:MM or HH:MM:SS format',
  }),
  endTime: Joi.string().pattern(timeRegex).required().messages({
    'any.required': 'End time is required',
    'string.pattern.base': 'End time must be in HH:MM or HH:MM:SS format',
  }),
  excludeExamId: Joi.number().integer().positive().allow(null),
});

module.exports = {
  createExamSchema,
  updateExamSchema,
  queryExamSchema,
  conflictCheckSchema,
};

