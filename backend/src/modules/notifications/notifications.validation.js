const Joi = require('joi');

const createNotificationSchema = Joi.object({
  userId: Joi.number().integer().positive().required().messages({
    'any.required': 'Target user ID is required',
  }),
  title: Joi.string().trim().max(200).required().messages({
    'any.required': 'Notification title is required',
  }),
  message: Joi.string().trim().required().messages({
    'any.required': 'Notification message is required',
  }),
  type: Joi.string()
    .valid('system', 'attendance_warning', 'assignment_due', 'result_published', 'complaint_update', 'announcement')
    .default('system'),
  referenceEntity: Joi.string().trim().max(50).allow(null),
  referenceId: Joi.number().integer().positive().allow(null),
});

const queryNotificationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  isRead: Joi.boolean(),
  type: Joi.string().valid('system', 'attendance_warning', 'assignment_due', 'result_published', 'complaint_update', 'announcement'),
});

module.exports = {
  createNotificationSchema,
  queryNotificationSchema,
};
