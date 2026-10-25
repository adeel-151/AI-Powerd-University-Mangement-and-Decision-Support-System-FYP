const express = require('express');
const ExamsController = require('./exams.controller');
const {
  createExamSchema,
  updateExamSchema,
  queryExamSchema,
  conflictCheckSchema,
} = require('./exams.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');
const Joi = require('joi');

const router = express.Router();

router.use(authenticate);

// 1. Examination Telemetry Stats (Admins, Dept Admins, Teachers)
router.get(
  '/stats',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  ExamsController.getStats
);

// 2. Student My Schedule (Returns scheduled papers for student's enrolled courses)
router.get(
  '/my-schedule',
  authorizeRole(ROLES.STUDENT, ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  ExamsController.getMySchedule
);

// 3. Official Student Examination Admit Card (With financial hold cross-check)
router.get(
  '/admit-card',
  authorizeRole(ROLES.STUDENT, ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  ExamsController.getAdmitCard
);

// 4. Automated Clash & Conflict Detection Desk
router.post(
  '/conflict-check',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(conflictCheckSchema),
  ExamsController.checkClash
);

// 5. List exams (Students see published only; Teachers & Admins see all)
router.get(
  '/',
  validateRequest(queryExamSchema, 'query'),
  ExamsController.listExams
);

// 6. Get single exam details
router.get('/:id', ExamsController.getExamById);

// 7. Schedule exam (Teachers, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(createExamSchema),
  ExamsController.createExam
);

// 8. Update exam schedule (Teachers, Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(updateExamSchema),
  ExamsController.updateExam
);

// 9. Publish / unpublish exam (Teachers, Admins)
router.patch(
  '/:id/publish',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  validateRequest(Joi.object({ isPublished: Joi.boolean().required() })),
  ExamsController.setPublished
);

// 10. Delete exam schedule (Teachers, Admins)
router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  ExamsController.deleteExam
);

module.exports = router;
