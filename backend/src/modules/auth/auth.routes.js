const express = require('express');
const rateLimit = require('express-rate-limit');
const AuthController = require('./auth.controller');
const validateRequest = require('../../middleware/validate-request');
const authenticate = require('../../middleware/authenticate');
const {
  loginSchema,
  verify2FaSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  refreshTokenSchema,
  changePasswordSchema,
} = require('./auth.validation');

const router = express.Router();

const authStrictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 500 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in 15 minutes.',
    },
  },
});

/**
 * Public Authentication Routes
 */
router.post('/login', authStrictLimiter, validateRequest({ body: loginSchema }), AuthController.login);
router.post('/verify-2fa', authStrictLimiter, validateRequest({ body: verify2FaSchema }), AuthController.verifyTwoFactor);
router.post('/forgot-password', authStrictLimiter, validateRequest({ body: forgotPasswordSchema }), AuthController.forgotPassword);
router.post('/reset-password', authStrictLimiter, validateRequest({ body: resetPasswordSchema }), AuthController.resetPassword);
router.post('/refresh', validateRequest({ body: refreshTokenSchema }), AuthController.refresh);
router.post('/refresh-token', validateRequest({ body: refreshTokenSchema }), AuthController.refresh);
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
