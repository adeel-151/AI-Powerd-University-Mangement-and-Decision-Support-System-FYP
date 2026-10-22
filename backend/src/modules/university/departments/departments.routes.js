const express = require('express');
const DepartmentsController = require('./departments.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const {
  createDepartmentSchema,
  updateDepartmentSchema,
  listDepartmentsQuerySchema,
} = require('./departments.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validateRequest({ query: listDepartmentsQuerySchema }),
  DepartmentsController.getDepartments
);

router.get('/:id', DepartmentsController.getDepartmentById);
router.get('/:id/telemetry', DepartmentsController.getDepartmentTelemetry);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN),
  validateRequest({ body: createDepartmentSchema }),
  DepartmentsController.createDepartment
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateDepartmentSchema }),
  DepartmentsController.updateDepartment
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  DepartmentsController.deleteDepartment
);

module.exports = router;
