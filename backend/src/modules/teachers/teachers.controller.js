const TeachersService = require('./teachers.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class TeachersController {
  static listTeachers = asyncHandler(async (req, res) => {
    const result = await TeachersService.listTeachers(req.query);
    return ApiResponse.paginated(res, result.teachers, result.pagination, 'Faculty directory retrieved successfully');
  });

  static getTeacherById = asyncHandler(async (req, res) => {
    const teacher = await TeachersService.getTeacherById(req.params.id);
    return ApiResponse.success(res, teacher, 'Teacher profile retrieved successfully');
  });

  static getCurrentTeacher = asyncHandler(async (req, res) => {
    const teacher = await TeachersService.getCurrentTeacherProfile(req.user.id);
    return ApiResponse.success(res, teacher, 'Your faculty profile retrieved successfully');
  });

  static createTeacher = asyncHandler(async (req, res) => {
    const teacher = await TeachersService.createTeacher(req.body, req.user, req);
    return ApiResponse.created(res, teacher, 'Teacher profile created successfully');
  });

  static updateTeacher = asyncHandler(async (req, res) => {
    const teacher = await TeachersService.updateTeacher(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, teacher, 'Teacher profile updated successfully');
  });

  static getAssignedSections = asyncHandler(async (req, res) => {
    const sections = await TeachersService.getAssignedSections(req.params.id, req.query.sessionId, req.user);
    return ApiResponse.success(res, sections, 'Assigned teaching sections retrieved successfully');
  });
}

module.exports = TeachersController;
