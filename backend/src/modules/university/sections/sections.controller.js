const SectionsService = require('./sections.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class SectionsController {
  static getSections = asyncHandler(async (req, res) => {
    const { sections, pagination } = await SectionsService.listSections(req.query);
    return ApiResponse.paginated(res, sections, pagination, StatusCodes.OK);
  });

  static getSemesterSummary = asyncHandler(async (req, res) => {
    const departmentId = req.query.departmentId || req.user?.departmentId;
    const sessionId = req.query.sessionId;
    const summary = await SectionsService.getSectionSummaryBySemester(departmentId, sessionId);
    return ApiResponse.success(res, summary, StatusCodes.OK);
  });

  static getSectionById = asyncHandler(async (req, res) => {
    const section = await SectionsService.getSectionById(req.params.id);
    return ApiResponse.success(res, section, StatusCodes.OK);
  });

  static createSection = asyncHandler(async (req, res) => {
    const section = await SectionsService.createSection(req.body, req.user?.id, req);
    return ApiResponse.success(res, section, StatusCodes.CREATED);
  });

  static updateSection = asyncHandler(async (req, res) => {
    const section = await SectionsService.updateSection(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, section, StatusCodes.OK);
  });

  static deleteSection = asyncHandler(async (req, res) => {
    const result = await SectionsService.deleteSection(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = SectionsController;
