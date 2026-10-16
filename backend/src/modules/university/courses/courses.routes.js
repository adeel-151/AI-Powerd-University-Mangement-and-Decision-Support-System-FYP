const express = require('express');
const CoursesController = require('./courses.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const {
  createCourseSchema,
  updateCourseSchema,
  addPrerequisiteSchema,
  listCoursesQuerySchema,
} = require('./courses.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validateRequest({ query: listCoursesQuerySchema }),
  CoursesController.getCourses
);

router.get('/:id', CoursesController.getCourseById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: createCourseSchema }),
  CoursesController.createCourse
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateCourseSchema }),
  CoursesController.updateCourse
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  CoursesController.deleteCourse
);

router.post(
  '/:id/prerequisites',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: addPrerequisiteSchema }),
  CoursesController.addPrerequisite
);

router.delete(
  '/:id/prerequisites/:prereqId',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  CoursesController.removePrerequisite
);

module.exports = router;
