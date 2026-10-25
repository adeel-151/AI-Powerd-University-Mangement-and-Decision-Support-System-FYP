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

  static validateBulk = asyncHandler(async (req, res) => {
    const report = await TeachersService.validateBulkTeachers(req.body.rows, req.user);
    return ApiResponse.success(res, report, 'Bulk faculty validation completed');
  });

  static importBulk = asyncHandler(async (req, res) => {
    const result = await TeachersService.importBulkTeachers(req.body.teachers, req.user, req);
    return ApiResponse.created(res, result, `Successfully imported ${result.importedCount} faculty members.`);
  });

  static bulkUpdateStatus = asyncHandler(async (req, res) => {
    const result = await TeachersService.bulkUpdateStatus(req.body.teacherIds, req.body.status, req.user, req);
    return ApiResponse.success(res, result, `Successfully updated status of ${result.updatedCount} faculty members.`);
  });

  static allocateSection = asyncHandler(async (req, res) => {
    const allocated = await TeachersService.allocateSection(req.params.id, req.body.sectionId, req.user, req);
    return ApiResponse.success(res, allocated, 'Course section successfully allocated to instructor.');
  });

  static deallocateSection = asyncHandler(async (req, res) => {
    const result = await TeachersService.deallocateSection(req.params.id, req.params.sectionId, req.user, req);
    return ApiResponse.success(res, result, 'Course section successfully deallocated.');
  });

  static getUnassignedSections = asyncHandler(async (req, res) => {
    const sections = await TeachersService.getUnassignedSections(req.user);
    return ApiResponse.success(res, sections, 'Unassigned course sections retrieved successfully');
  });

  static resetPassword = asyncHandler(async (req, res) => {
    const result = await TeachersService.resetTeacherPassword(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, result, result.message);
  });
}

module.exports = TeachersController;

