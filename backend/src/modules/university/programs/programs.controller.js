const ProgramsService = require('./programs.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class ProgramsController {
  static getPrograms = asyncHandler(async (req, res) => {
    const programs = await ProgramsService.getAllPrograms(req.query);
    return ApiResponse.success(res, programs, StatusCodes.OK);
  });

  static getProgramById = asyncHandler(async (req, res) => {
    const program = await ProgramsService.getProgramById(req.params.id);
    return ApiResponse.success(res, program, StatusCodes.OK);
  });

  static createProgram = asyncHandler(async (req, res) => {
    const program = await ProgramsService.createProgram(req.body, req.user?.id, req);
    return ApiResponse.success(res, program, StatusCodes.CREATED);
  });

  static updateProgram = asyncHandler(async (req, res) => {
    const program = await ProgramsService.updateProgram(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, program, StatusCodes.OK);
  });

  static deleteProgram = asyncHandler(async (req, res) => {
    const result = await ProgramsService.deleteProgram(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = ProgramsController;
