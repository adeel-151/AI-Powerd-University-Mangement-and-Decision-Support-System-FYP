const express = require('express');
const ProgramsController = require('./programs.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const {
  createProgramSchema,
  updateProgramSchema,
  listProgramsQuerySchema,
} = require('./programs.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validateRequest({ query: listProgramsQuerySchema }),
  ProgramsController.getPrograms
);

router.get('/:id', ProgramsController.getProgramById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: createProgramSchema }),
  ProgramsController.createProgram
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateProgramSchema }),
  ProgramsController.updateProgram
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  ProgramsController.deleteProgram
);

module.exports = router;
