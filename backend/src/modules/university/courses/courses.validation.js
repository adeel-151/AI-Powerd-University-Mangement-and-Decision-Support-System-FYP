const Joi = require('joi');

const createCourseSchema = Joi.object({
  departmentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Department ID is required',
  }),
  courseCode: Joi.string().trim().max(20).uppercase().required().messages({
    'any.required': 'Course code is required (e.g. CS-201)',
  }),
  title: Joi.string().trim().max(200).required().messages({
    'any.required': 'Course title is required',
  }),
  creditHours: Joi.number().integer().min(1).max(6).default(3),
  lectureHours: Joi.number().integer().min(0).default(3),
  labHours: Joi.number().integer().min(0).default(0),
  semester: Joi.number().integer().min(1).max(12).default(1),
  courseType: Joi.string().valid('Core', 'Elective', 'General', 'Lab', 'Project').default('Core'),
  description: Joi.string().trim().optional().allow(null, ''),
  syllabus: Joi.string().trim().optional().allow(null, ''),
  prerequisiteIds: Joi.array().items(Joi.number().integer().positive()).optional(),
}).custom((value, helpers) => {
  if (value.lectureHours + value.labHours === 0) {
    return helpers.message('Combined lecture and lab hours must be greater than zero');
  }
  return value;
});

const updateCourseSchema = Joi.object({
  departmentId: Joi.number().integer().positive().optional(),
  courseCode: Joi.string().trim().max(20).uppercase().optional(),
  title: Joi.string().trim().max(200).optional(),
  creditHours: Joi.number().integer().min(1).max(6).optional(),
  lectureHours: Joi.number().integer().min(0).optional(),
  labHours: Joi.number().integer().min(0).optional(),
  semester: Joi.number().integer().min(1).max(12).optional(),
  courseType: Joi.string().valid('Core', 'Elective', 'General', 'Lab', 'Project').optional(),
  description: Joi.string().trim().optional().allow(null, ''),
  syllabus: Joi.string().trim().optional().allow(null, ''),
}).min(1);

const addPrerequisiteSchema = Joi.object({
  prerequisiteCourseId: Joi.number().integer().positive().required().messages({
    'any.required': 'Prerequisite course ID is required',
  }),
});

const listCoursesQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  departmentId: Joi.number().integer().positive().optional(),
  semester: Joi.number().integer().min(1).max(12).optional(),
  courseType: Joi.string().valid('Core', 'Elective', 'General', 'Lab', 'Project').optional(),
  search: Joi.string().trim().max(100).optional(),
});

module.exports = {
  createCourseSchema,
  updateCourseSchema,
  addPrerequisiteSchema,
  listCoursesQuerySchema,
};
