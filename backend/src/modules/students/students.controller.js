const StudentsService = require('./students.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class StudentsController {
  static listStudents = asyncHandler(async (req, res) => {
    const result = await StudentsService.listStudents(req.query);
    return ApiResponse.paginated(res, result.students, result.pagination, 'Students retrieved successfully');
  });

  static getStudentById = asyncHandler(async (req, res) => {
    const student = await StudentsService.getStudentById(req.params.id, req.user);
    return ApiResponse.success(res, student, 'Student profile retrieved successfully');
  });

  static getCurrentStudent = asyncHandler(async (req, res) => {
    const student = await StudentsService.getCurrentStudentProfile(req.user.id);
    return ApiResponse.success(res, student, 'Your student profile retrieved successfully');
  });

  static generateRollNumber = asyncHandler(async (req, res) => {
    const result = await StudentsService.generateRollNumber(req.query);
    return ApiResponse.success(res, result, 'Roll number generated successfully');
  });

  static createStudent = asyncHandler(async (req, res) => {
    const student = await StudentsService.createStudent(req.body, req.user, req);
    return ApiResponse.created(res, student, 'Student profile created successfully');
  });

  static updateStudent = asyncHandler(async (req, res) => {
    const student = await StudentsService.updateStudent(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, student, 'Student profile updated successfully');
  });

  static getAcademicSummary = asyncHandler(async (req, res) => {
    const summary = await StudentsService.getAcademicSummary(req.params.id, req.user);
    return ApiResponse.success(res, summary, 'Academic summary retrieved successfully');
  });

  static validateBulk = asyncHandler(async (req, res) => {
    const report = await StudentsService.validateBulkStudents(req.body.rows, req.user);
    return ApiResponse.success(res, report, 'Bulk students validation completed');
  });

  static importBulk = asyncHandler(async (req, res) => {
    const result = await StudentsService.importBulkStudents(req.body.students, req.user, req);
    return ApiResponse.created(res, result, `Successfully imported ${result.importedCount} students.`);
  });

  static bulkUpdateStatus = asyncHandler(async (req, res) => {
    const result = await StudentsService.bulkUpdateStatus(req.body.studentIds, req.body.status, req.user, req);
    return ApiResponse.success(res, result, `Successfully updated status of ${result.updatedCount} students.`);
  });

  static bulkAssign = asyncHandler(async (req, res) => {
    const result = await StudentsService.bulkAssign(req.body.studentIds, req.body, req.user, req);
    return ApiResponse.success(res, result, `Successfully assigned ${result.updatedCount} students.`);
  });
}

module.exports = StudentsController;
