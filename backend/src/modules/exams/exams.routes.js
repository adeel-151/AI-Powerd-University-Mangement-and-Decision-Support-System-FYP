const express = require('express');
const ExamsController = require('./exams.controller');
const {
  createExamSchema,
  updateExamSchema,
  queryExamSchema,
} = require('./exams.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');
const Joi = require('joi');

const router = express.Router();

router.use(authenticate);

// List exams (Students see published only; Teachers & Admins see all)
router.get(
  '/',
  validateRequest(queryExamSchema, 'query'),
  ExamsController.listExams
);

// Get single exam details
router.get('/:id', ExamsController.getExamById);

// Schedule exam (Teachers, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(createExamSchema),
  ExamsController.createExam
);

// Update exam schedule (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateExamSchema),
  ExamsController.updateExam
);

// Publish / unpublish exam (Teachers, Admins)
router.patch(
  '/:id/publish',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(Joi.object({ isPublished: Joi.boolean().required() })),
  ExamsController.setPublished
);

// Delete exam schedule (Teachers, Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  ExamsController.deleteExam
);

module.exports = router;
