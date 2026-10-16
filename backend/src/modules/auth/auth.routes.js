const express = require('express');
const AuthController = require('./auth.controller');
const validateRequest = require('../../middleware/validate-request');
const authenticate = require('../../middleware/authenticate');
const {
  loginSchema,
  refreshTokenSchema,
  changePasswordSchema,
} = require('./auth.validation');

const router = express.Router();

/**
 * Public Authentication Routes
 */
router.post('/login', validateRequest({ body: loginSchema }), AuthController.login);
router.post('/refresh', validateRequest({ body: refreshTokenSchema }), AuthController.refresh);
router.post('/logout', AuthController.logout);

/**
 * Protected Authentication Routes
 */
router.get('/me', authenticate, AuthController.getMe);
router.post(
  '/change-password',
  authenticate,
  validateRequest({ body: changePasswordSchema }),
  AuthController.changePassword
);

module.exports = router;
