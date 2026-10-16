const express = require('express');
const AcademicSessionsController = require('./academic-sessions.controller');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');
const {
  createAcademicSessionSchema,
  updateAcademicSessionSchema,
} = require('./academic-sessions.validation');

const router = express.Router();

router.use(authenticate);

router.get('/', AcademicSessionsController.getSessions);
router.get('/active', AcademicSessionsController.getActiveSession);
router.get('/:id', AcademicSessionsController.getSessionById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: createAcademicSessionSchema }),
  AcademicSessionsController.createSession
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateAcademicSessionSchema }),
  AcademicSessionsController.updateSession
);

router.patch(
  '/:id/activate',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  AcademicSessionsController.activateSession
);

module.exports = router;
