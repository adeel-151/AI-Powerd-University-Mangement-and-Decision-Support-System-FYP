const express = require('express');
const UsersController = require('./users.controller');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const authorizePermission = require('../../middleware/authorize-permission');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');
const {
  createUserSchema,
  updateUserSchema,
  assignRolesSchema,
  listUsersQuerySchema,
} = require('./users.validation');

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

/**
 * Self User Endpoints (Sec. 10.2 parity)
 */
router.get('/me', UsersController.getMe);
router.patch('/me', validateRequest({ body: updateUserSchema }), UsersController.updateMe);

/**
 * User Management Endpoints
 */
router.get(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  authorizePermission('users:read'),
  validateRequest({ query: listUsersQuerySchema }),
  UsersController.getUsers
);

router.get('/:id', UsersController.getUserById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN),
  authorizePermission('users:create'),
  validateRequest({ body: createUserSchema }),
  UsersController.createUser
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateUserSchema }),
  UsersController.updateUser
);

router.post(
  '/:id/roles',
  authorizeRole(ROLES.SUPER_ADMIN),
  authorizePermission('roles:assign'),
  validateRequest({ body: assignRolesSchema }),
  UsersController.assignRoles
);

module.exports = router;
