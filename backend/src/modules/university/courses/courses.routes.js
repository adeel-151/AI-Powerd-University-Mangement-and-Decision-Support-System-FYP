const express = require('express');
const CoursesController = require('./courses.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const { cacheResponse, invalidateCacheTag } = require('../../../middleware/cache');
const {
  createCourseSchema,
  updateCourseSchema,
  addPrerequisiteSchema,
  listCoursesQuerySchema,
} = require('./courses.validation');

const router = express.Router();

router.use(authenticate);

// Auto-invalidate courses cache tag on mutating actions
const invalidateCourses = (_req, _res, next) => {
  invalidateCacheTag('courses');
  next();
};

router.get(
  '/',
  validateRequest({ query: listCoursesQuerySchema }),
  cacheResponse({ ttlSeconds: 180, tag: 'courses' }),
  CoursesController.getCourses
);

router.get(
  '/curriculum-summary',
  cacheResponse({ ttlSeconds: 120, tag: 'courses' }),
  CoursesController.getCurriculumSummary
);

router.get('/:id', cacheResponse({ ttlSeconds: 180, tag: 'courses' }), CoursesController.getCourseById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: createCourseSchema }),
  invalidateCourses,
  CoursesController.createCourse
);

router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateCourseSchema }),
  invalidateCourses,
  CoursesController.updateCourse
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateCourseSchema }),
  invalidateCourses,
  CoursesController.updateCourse
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  invalidateCourses,
  CoursesController.deleteCourse
);

router.post(
  '/:id/prerequisites',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: addPrerequisiteSchema }),
  invalidateCourses,
  CoursesController.addPrerequisite
);

router.delete(
  '/:id/prerequisites/:prereqId',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  invalidateCourses,
  CoursesController.removePrerequisite
);

module.exports = router;
