const AcademicSessionsService = require('./academic-sessions.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class AcademicSessionsController {
  static getSessions = asyncHandler(async (req, res) => {
    const sessions = await AcademicSessionsService.getAllSessions(req.query);
    return ApiResponse.success(res, sessions, StatusCodes.OK);
  });

  static getActiveSession = asyncHandler(async (_req, res) => {
    const session = await AcademicSessionsService.getActiveSession();
    return ApiResponse.success(res, session, StatusCodes.OK);
  });

  static getSessionById = asyncHandler(async (req, res) => {
    const session = await AcademicSessionsService.getSessionById(req.params.id);
    return ApiResponse.success(res, session, StatusCodes.OK);
  });

  static createSession = asyncHandler(async (req, res) => {
    const session = await AcademicSessionsService.createSession(req.body, req.user?.id, req);
    return ApiResponse.success(res, session, StatusCodes.CREATED);
  });

  static updateSession = asyncHandler(async (req, res) => {
    const session = await AcademicSessionsService.updateSession(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, session, StatusCodes.OK);
  });

  static activateSession = asyncHandler(async (req, res) => {
    const session = await AcademicSessionsService.activateSession(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, session, StatusCodes.OK);
  });
}

module.exports = AcademicSessionsController;
