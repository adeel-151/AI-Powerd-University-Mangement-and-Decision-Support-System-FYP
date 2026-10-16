const Joi = require('joi');

const createSubmissionSchema = Joi.object({
  assignmentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Assignment ID is required',
  }),
  studentId: Joi.number().integer().positive().messages({
    'number.base': 'Student ID must be a valid number',
  }),
  submissionText: Joi.string().trim().allow('', null),
  attachmentUrl: Joi.string().uri().allow('', null),
}).or('submissionText', 'attachmentUrl').messages({
  'object.missing': 'Either submission text or an attachment URL must be provided',
});

const gradeSubmissionSchema = Joi.object({
  marksObtained: Joi.number().precision(2).min(0).required().messages({
    'any.required': 'Marks obtained is required',
    'number.min': 'Marks cannot be negative',
  }),
  feedback: Joi.string().trim().max(1000).allow('', null),
});

const querySubmissionSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  assignmentId: Joi.number().integer().positive(),
  studentId: Joi.number().integer().positive(),
  status: Joi.string().valid('submitted', 'late', 'graded', 'resubmitted'),
});

module.exports = {
  createSubmissionSchema,
  gradeSubmissionSchema,
  querySubmissionSchema,
};
