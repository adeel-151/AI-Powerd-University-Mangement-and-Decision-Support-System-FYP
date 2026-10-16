const express = require('express');
const FacultiesController = require('./faculties.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const { createFacultySchema, updateFacultySchema } = require('./faculties.validation');

const router = express.Router();

router.use(authenticate);

router.get('/', FacultiesController.getFaculties);
router.get('/:id', FacultiesController.getFacultyById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN),
  validateRequest({ body: createFacultySchema }),
  FacultiesController.createFaculty
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  validateRequest({ body: updateFacultySchema }),
  FacultiesController.updateFaculty
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  FacultiesController.deleteFaculty
);

module.exports = router;
