const CoursesService = require('./courses.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class CoursesController {
  static getCourses = asyncHandler(async (req, res) => {
    const { courses, pagination } = await CoursesService.listCourses(req.query);
    return ApiResponse.paginated(res, courses, pagination, StatusCodes.OK);
  });

  static getCurriculumSummary = asyncHandler(async (req, res) => {
    const departmentId = req.query.departmentId || req.user?.departmentId;
    const summary = await CoursesService.getCurriculumSummary(departmentId);
    return ApiResponse.success(res, summary, StatusCodes.OK);
  });

  static getCourseById = asyncHandler(async (req, res) => {
    const course = await CoursesService.getCourseById(req.params.id);
    return ApiResponse.success(res, course, StatusCodes.OK);
  });

  static createCourse = asyncHandler(async (req, res) => {
    const course = await CoursesService.createCourse(req.body, req.user?.id, req);
    return ApiResponse.success(res, course, StatusCodes.CREATED);
  });

  static updateCourse = asyncHandler(async (req, res) => {
    const course = await CoursesService.updateCourse(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, course, StatusCodes.OK);
  });

  static deleteCourse = asyncHandler(async (req, res) => {
    const result = await CoursesService.deleteCourse(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, result, StatusCodes.OK);
  });

  static addPrerequisite = asyncHandler(async (req, res) => {
    const course = await CoursesService.addPrerequisite(
      req.params.id,
      req.body.prerequisiteCourseId,
      req.user?.id,
      req
    );
    return ApiResponse.success(res, course, StatusCodes.CREATED);
  });

  static removePrerequisite = asyncHandler(async (req, res) => {
    const result = await CoursesService.removePrerequisite(
      req.params.id,
      req.params.prereqId,
      req.user?.id,
      req
    );
    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = CoursesController;
