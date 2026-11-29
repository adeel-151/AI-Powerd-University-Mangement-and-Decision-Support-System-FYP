const AuthService = require('./auth.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};

class AuthController {
  /**
   * POST /api/v1/auth/login
   */
  static login = asyncHandler(async (req, res) => {
    const { email, password, otpCode, challengeToken } = req.body;
    const result = await AuthService.login({ email, password, otpCode, challengeToken, req });

    if (result.requiresTwoFactor) {
      return ApiResponse.success(res, result, StatusCodes.OK);
    }

    res.cookie('refreshToken', result.refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie('access_token', result.accessToken, {
      ...COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000,
    });

    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/verify-2fa
   */
  static verifyTwoFactor = asyncHandler(async (req, res) => {
    const { challengeToken, otpCode } = req.body;
    const result = await AuthService.verifyTwoFactor({ challengeToken, otpCode, req });

    res.cookie('refreshToken', result.refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie('access_token', result.accessToken, {
      ...COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000,
    });

    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/refresh (and /refresh-token alias)
   */
  static refresh = asyncHandler(async (req, res) => {
    const token = req.body.refreshToken || req.cookies?.refreshToken;
    const result = await AuthService.refreshSession({ token, req });

    res.cookie('refreshToken', result.refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie('access_token', result.accessToken, {
      ...COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000,
    });

    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/logout
   */
  static logout = asyncHandler(async (req, res) => {
    const refreshToken = req.body?.refreshToken || req.cookies?.refreshToken || null;
    const result = await AuthService.logout({
      refreshToken,
      userId: req.user?.id || null,
      req,
    });

    res.clearCookie('refreshToken', COOKIE_OPTIONS);
    res.clearCookie('access_token', COOKIE_OPTIONS);

    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/forgot-password
   */
  static forgotPassword = asyncHandler(async (req, res) => {
    const result = await AuthService.forgotPassword({ email: req.body.email, req });
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/reset-password
   */
  static resetPassword = asyncHandler(async (req, res) => {
    const { token, newPassword } = req.body;
    const result = await AuthService.resetPassword({ token, newPassword, req });
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * GET /api/v1/auth/me
   */
  static getMe = asyncHandler(async (req, res) => {
    return ApiResponse.success(res, req.user, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/change-password
   */
  static changePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const result = await AuthService.changePassword({
      userId: req.user.id,
      currentPassword,
      newPassword,
      req,
    });

    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = AuthController;
