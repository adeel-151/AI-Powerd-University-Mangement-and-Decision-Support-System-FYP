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
    const { email, password } = req.body;
    const result = await AuthService.login({ email, password, req });

    // Set HttpOnly refresh token cookie
    res.cookie('refreshToken', result.refreshToken, {
      ...COOKIE_OPTIONS,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    // Optionally set access token cookie for browser clients
    res.cookie('access_token', result.accessToken, {
      ...COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000, // 15 mins
    });

    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/auth/refresh
   */
  static refresh = asyncHandler(async (req, res) => {
    const token = req.body.refreshToken || req.cookies?.refreshToken;
    const result = await AuthService.refreshSession({ token });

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
  static logout = asyncHandler(async (_req, res) => {
    res.clearCookie('refreshToken', COOKIE_OPTIONS);
    res.clearCookie('access_token', COOKIE_OPTIONS);

    return ApiResponse.success(res, { message: 'Logged out successfully.' }, StatusCodes.OK);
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
