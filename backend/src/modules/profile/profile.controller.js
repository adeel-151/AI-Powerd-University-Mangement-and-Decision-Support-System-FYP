const ProfileService = require('./profile.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class ProfileController {
  /**
   * GET /api/v1/profile/me
   */
  static getProfile = asyncHandler(async (req, res) => {
    const profile = await ProfileService.getProfile(req.user.id, req.user, req);
    return ApiResponse.success(res, profile, StatusCodes.OK);
  });

  /**
   * PUT /api/v1/profile/me
   */
  static updateProfile = asyncHandler(async (req, res) => {
    const updated = await ProfileService.updateProfile(req.user.id, req.body, req.user, req);
    return ApiResponse.success(res, updated, StatusCodes.OK);
  });

  /**
   * POST /api/v1/profile/change-password
   */
  static changePassword = asyncHandler(async (req, res) => {
    const result = await ProfileService.changePassword({
      userId: req.user.id,
      currentPassword: req.body.currentPassword,
      newPassword: req.body.newPassword,
      req,
    });
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/profile/2fa/toggle
   */
  static toggle2FA = asyncHandler(async (req, res) => {
    const result = await ProfileService.toggle2FA({
      userId: req.user.id,
      enable: req.body.enable,
      req,
    });
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/profile/notifications/preferences
   */
  static updateNotificationPreferences = asyncHandler(async (req, res) => {
    const result = await ProfileService.updateNotificationPreferences({
      userId: req.user.id,
      preferences: req.body,
      req,
    });
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/profile/sessions/revoke-others
   */
  static revokeOtherSessions = asyncHandler(async (req, res) => {
    const currentRefreshToken = req.body?.refreshToken || req.cookies?.refreshToken || null;
    const result = await ProfileService.revokeOtherSessions({
      userId: req.user.id,
      currentRefreshToken,
      req,
    });
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  /**
   * POST /api/v1/profile/requests
   */
  static submitChangeRequest = asyncHandler(async (req, res) => {
    const result = await ProfileService.submitChangeRequest({
      userId: req.user.id,
      ...req.body,
      req,
    });
    return ApiResponse.created(res, result);
  });

  /**
   * GET /api/v1/profile/requests
   */
  static listChangeRequests = asyncHandler(async (req, res) => {
    const requests = await ProfileService.listChangeRequests(req.user);
    return ApiResponse.success(res, requests, StatusCodes.OK);
  });

  /**
   * PATCH /api/v1/profile/requests/:id
   */
  static reviewChangeRequest = asyncHandler(async (req, res) => {
    const result = await ProfileService.reviewChangeRequest(
      req.params.id,
      req.body,
      req.user,
      req
    );
    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = ProfileController;
