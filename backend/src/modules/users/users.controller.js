const UsersService = require('./users.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { AuthorizationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');
const { StatusCodes } = require('http-status-codes');

class UsersController {
  /**
   * GET /api/v1/users/me
   */
  static getMe = asyncHandler(async (req, res) => {
    const user = await UsersService.getUserById(req.user.id);
    return ApiResponse.success(res, user, StatusCodes.OK);
  });

  /**
   * PATCH /api/v1/users/me
   */
  static updateMe = asyncHandler(async (req, res) => {
    const { firstName, lastName, phoneNumber, avatarUrl } = req.body;
    const isSuperAdmin = req.user.roles?.includes(ROLES.SUPER_ADMIN);
    const allowedPayload = isSuperAdmin
      ? { firstName, lastName, phoneNumber, avatarUrl }
      : { phoneNumber, avatarUrl };
    const user = await UsersService.updateUser(req.user.id, allowedPayload, req.user.id, req);
    return ApiResponse.success(res, user, StatusCodes.OK);
  });

  /**
   * GET /api/v1/users
   */
  static getUsers = asyncHandler(async (req, res) => {
    const { users, pagination } = await UsersService.listUsers(req.query);
    return ApiResponse.paginated(res, users, pagination, StatusCodes.OK);
  });

  /**
   * GET /api/v1/users/:id
   */
  static getUserById = asyncHandler(async (req, res) => {
    const isAdmin =
      req.user.roles?.includes(ROLES.SUPER_ADMIN) ||
      req.user.roles?.includes(ROLES.DEPARTMENT_ADMIN);

    if (!isAdmin && String(req.user.id) !== String(req.params.id)) {
      throw new AuthorizationError('You are only authorized to view your own user account.');
    }

    const user = await UsersService.getUserById(req.params.id);
    return ApiResponse.success(res, user, StatusCodes.OK);
  });

  /**
   * POST /api/v1/users
   */
  static createUser = asyncHandler(async (req, res) => {
    const user = await UsersService.createUser(req.body, req.user?.id, req);
    return ApiResponse.success(res, user, StatusCodes.CREATED);
  });

  /**
   * PATCH /api/v1/users/:id
   */
  static updateUser = asyncHandler(async (req, res) => {
    const user = await UsersService.updateUser(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, user, StatusCodes.OK);
  });

  /**
   * POST /api/v1/users/:id/roles
   */
  static assignRoles = asyncHandler(async (req, res) => {
    const user = await UsersService.assignRoles(
      req.params.id,
      req.body.roles,
      req.user?.id,
      req,
      req.body.departmentId
    );
    return ApiResponse.success(res, user, StatusCodes.OK);
  });
}

module.exports = UsersController;
