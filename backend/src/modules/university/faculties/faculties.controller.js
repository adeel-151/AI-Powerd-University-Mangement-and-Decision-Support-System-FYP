const FacultiesService = require('./faculties.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class FacultiesController {
  static getFaculties = asyncHandler(async (_req, res) => {
    const faculties = await FacultiesService.getAllFaculties();
    return ApiResponse.success(res, faculties, StatusCodes.OK);
  });

  static getFacultyById = asyncHandler(async (req, res) => {
    const faculty = await FacultiesService.getFacultyById(req.params.id);
    return ApiResponse.success(res, faculty, StatusCodes.OK);
  });

  static createFaculty = asyncHandler(async (req, res) => {
    const faculty = await FacultiesService.createFaculty(req.body, req.user?.id, req);
    return ApiResponse.success(res, faculty, StatusCodes.CREATED);
  });

  static updateFaculty = asyncHandler(async (req, res) => {
    const faculty = await FacultiesService.updateFaculty(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, faculty, StatusCodes.OK);
  });

  static deleteFaculty = asyncHandler(async (req, res) => {
    const result = await FacultiesService.deleteFaculty(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = FacultiesController;
