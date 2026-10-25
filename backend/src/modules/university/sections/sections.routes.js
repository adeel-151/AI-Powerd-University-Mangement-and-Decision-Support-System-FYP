const express = require('express');
const SectionsController = require('./sections.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const {
  createSectionSchema,
  updateSectionSchema,
  listSectionsQuerySchema,
} = require('./sections.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validateRequest({ query: listSectionsQuerySchema }),
  SectionsController.getSections
);

router.get(
  '/semester-summary',
  SectionsController.getSemesterSummary
);

router.get('/:id', SectionsController.getSectionById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: createSectionSchema }),
  SectionsController.createSection
);

router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateSectionSchema }),
  SectionsController.updateSection
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateSectionSchema }),
  SectionsController.updateSection
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  SectionsController.deleteSection
);

module.exports = router;
