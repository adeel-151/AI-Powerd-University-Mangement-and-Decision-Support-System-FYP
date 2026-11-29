const Joi = require('joi');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:([0-5]\d))?$/;

const createSlotSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Section ID is required',
  }),
  roomId: Joi.number().integer().positive().required().messages({
    'any.required': 'Room ID is required',
  }),
  dayOfWeek: Joi.string()
    .valid('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')
    .required()
    .messages({
      'any.required': 'Day of week is required',
    }),
  startTime: Joi.string().pattern(timeRegex).required().messages({
    'any.required': 'Start time is required',
    'string.pattern.base': 'Start time must be in HH:MM or HH:MM:SS format (24-hour)',
  }),
  endTime: Joi.string().pattern(timeRegex).required().messages({
    'any.required': 'End time is required',
    'string.pattern.base': 'End time must be in HH:MM or HH:MM:SS format (24-hour)',
  }),
  approvalStatus: Joi.string().valid('draft', 'approved').default('approved'),
});

const updateSlotSchema = Joi.object({
  roomId: Joi.number().integer().positive(),
  dayOfWeek: Joi.string().valid('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'),
  startTime: Joi.string().pattern(timeRegex),
  endTime: Joi.string().pattern(timeRegex),
  approvalStatus: Joi.string().valid('draft', 'approved', 'rejected'),
}).min(1);

const queryTimetableSchema = Joi.object({
  sectionId: Joi.number().integer().positive(),
  roomId: Joi.number().integer().positive(),
  teacherId: Joi.number().integer().positive(),
  studentId: Joi.number().integer().positive(),
  dayOfWeek: Joi.string().valid('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'),
  departmentId: Joi.number().integer().positive(),
  sessionId: Joi.number().integer().positive(),
  approvalStatus: Joi.string().valid('draft', 'approved', 'rejected'),
});

const queryWeeklyScheduleSchema = Joi.object({
  sectionId: Joi.number().integer().positive(),
  roomId: Joi.number().integer().positive(),
  teacherId: Joi.number().integer().positive(),
  studentId: Joi.number().integer().positive(),
  departmentId: Joi.number().integer().positive(),
}).min(1).messages({
  'object.min': 'At least one filter (sectionId, roomId, teacherId, studentId, or departmentId) must be provided for weekly schedule',
});

const checkCollisionSchema = Joi.object({
  sectionId: Joi.number().integer().positive().required(),
  roomId: Joi.number().integer().positive().required(),
  dayOfWeek: Joi.string()
    .valid('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')
    .required(),
  startTime: Joi.string().pattern(timeRegex).required(),
  endTime: Joi.string().pattern(timeRegex).required(),
  excludeSlotId: Joi.number().integer().positive().optional().allow(null),
});

const autoGenerateTimetableSchema = Joi.object({
  departmentId: Joi.number().integer().positive().optional().allow(null),
  sessionId: Joi.number().integer().positive().optional().allow(null),
  mode: Joi.string().valid('dry-run', 'draft', 'commit').default('draft'),
  days: Joi.array().items(
    Joi.string().valid('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')
  ).optional(),
  maxSections: Joi.number().integer().min(1).max(100).default(20),
});

const approveTimetableSchema = Joi.object({
  slotIds: Joi.array().items(Joi.number().integer().positive()).min(1).optional(),
  departmentId: Joi.number().integer().positive().optional().allow(null),
  sessionId: Joi.number().integer().positive().optional().allow(null),
  approvalStatus: Joi.string().valid('approved', 'rejected').default('approved'),
});

module.exports = {
  createSlotSchema,
  updateSlotSchema,
  queryTimetableSchema,
  queryWeeklyScheduleSchema,
  checkCollisionSchema,
  autoGenerateTimetableSchema,
  approveTimetableSchema,
};

