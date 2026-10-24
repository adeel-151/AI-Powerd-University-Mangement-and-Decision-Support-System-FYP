const Joi = require('joi');

const createAttendanceSessionSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
  }),
  teacherId: Joi.number().integer().positive().messages({
    'number.base': 'Teacher ID must be a valid number',
  }),
  roomId: Joi.number().integer().positive().allow(null),
  sessionDate: Joi.date().iso().required().messages({
    'any.required': 'Session date is required',
  }),
  slotNumber: Joi.number().integer().min(1).max(12).required().messages({
    'any.required': 'Lecture slot number (1-12) is required',
    'number.min': 'Slot number must be between 1 and 12',
    'number.max': 'Slot number must be between 1 and 12',
  }),
  topicCovered: Joi.string().trim().max(255).allow('', null),
  status: Joi.string().valid('draft', 'submitted').default('submitted'),
});

const updateAttendanceSessionSchema = Joi.object({
  roomId: Joi.number().integer().positive().allow(null),
  topicCovered: Joi.string().trim().max(255).allow('', null),
  status: Joi.string().valid('draft', 'submitted', 'amended'),
  amendmentReason: Joi.string().trim().max(500).allow('', null),
}).min(1);

const submitAttendanceRecordsSchema = Joi.object({
  status: Joi.string().valid('draft', 'submitted', 'amended').default('submitted'),
  amendmentReason: Joi.string().trim().max(500).allow('', null),
  records: Joi.array()
    .items(
      Joi.object({
        studentId: Joi.number().integer().positive().required(),
        status: Joi.string().valid('present', 'absent', 'late', 'excused').required(),
        remarks: Joi.string().trim().max(255).allow('', null),
      })
    )
    .min(1)
    .required()
    .messages({
      'any.required': 'Attendance records array is required',
      'array.min': 'At least one student attendance record must be submitted',
    }),
});

const queryAttendanceSessionSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sectionId: Joi.number().integer().positive(),
  teacherId: Joi.number().integer().positive(),
  dateFrom: Joi.date().iso(),
  dateTo: Joi.date().iso(),
});

const queryDailySectionReportSchema = Joi.object({
  date: Joi.date().iso().default(() => new Date().toISOString().split('T')[0]),
});

module.exports = {
  createAttendanceSessionSchema,
  updateAttendanceSessionSchema,
  submitAttendanceRecordsSchema,
  queryAttendanceSessionSchema,
  queryDailySectionReportSchema,
};
