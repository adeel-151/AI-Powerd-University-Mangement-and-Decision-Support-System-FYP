const Joi = require('joi');

const sectionStatuses = ['open', 'closed', 'archived'];

const createSectionSchema = Joi.object({
  courseId: Joi.number().integer().positive().required().messages({
    'any.required': 'Course ID is required',
  }),
  sessionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Academic Session ID is required',
  }),
  teacherId: Joi.number().integer().positive().optional().allow(null),
  sectionName: Joi.string().trim().max(20).required().messages({
    'any.required': 'Section name is required (e.g. BSCS-4A)',
  }),
  maxCapacity: Joi.number().integer().min(1).default(50),
  status: Joi.string().valid(...sectionStatuses).default('open'),
  semester: Joi.number().integer().min(1).max(12).optional(),
});

const updateSectionSchema = Joi.object({
  teacherId: Joi.number().integer().positive().optional().allow(null),
  sectionName: Joi.string().trim().max(20).optional(),
  maxCapacity: Joi.number().integer().min(1).optional(),
  status: Joi.string().valid(...sectionStatuses).optional(),
  semester: Joi.number().integer().min(1).max(12).optional(),
}).min(1);

const listSectionsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  departmentId: Joi.number().integer().positive().optional(),
  courseId: Joi.number().integer().positive().optional(),
  sessionId: Joi.number().integer().positive().optional(),
  teacherId: Joi.number().integer().positive().optional(),
  status: Joi.string().valid(...sectionStatuses).optional(),
  semester: Joi.number().integer().min(1).max(12).optional(),
  search: Joi.string().trim().max(50).optional(),
});

module.exports = {
  createSectionSchema,
  updateSectionSchema,
  listSectionsQuerySchema,
};
