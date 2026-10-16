const UsersService = require('./users.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class UsersController {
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
    const user = await UsersService.assignRoles(req.params.id, req.body.roles, req.user?.id, req);
    return ApiResponse.success(res, user, StatusCodes.OK);
  });
}

module.exports = UsersController;
