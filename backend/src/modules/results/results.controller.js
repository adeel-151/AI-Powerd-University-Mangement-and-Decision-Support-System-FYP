const ResultsService = require('./results.service');
const StudentsRepository = require('../students/students.repository');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { ROLES } = require('../../constants/roles');

class ResultsController {
  static listResults = asyncHandler(async (req, res) => {
    const result = await ResultsService.listResults(req.query, req.user);
    return ApiResponse.paginated(res, result.results, result.pagination, 'Exam results retrieved successfully');
  });

  static getResultById = asyncHandler(async (req, res) => {
    const result = await ResultsService.getResultById(req.params.id, req.user);
    return ApiResponse.success(res, result, 'Exam result retrieved successfully');
  });

  static recordResult = asyncHandler(async (req, res) => {
    const result = await ResultsService.recordResult(req.body, req.user, req);
    return ApiResponse.created(res, result, 'Exam score recorded successfully');
  });

  static bulkRecordResults = asyncHandler(async (req, res) => {
    const results = await ResultsService.bulkRecordResults(
      req.body.examId,
      req.body.results,
      req.user,
      req
    );
    return ApiResponse.success(res, results, 'Bulk examination scores saved successfully');
  });

  static updateResult = asyncHandler(async (req, res) => {
    const result = await ResultsService.updateResult(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, result, 'Exam score updated successfully');
  });

  static getExamSummary = asyncHandler(async (req, res) => {
    const summary = await ResultsService.getExamSummary(req.params.examId);
    return ApiResponse.success(res, summary, 'Examination statistical summary retrieved');
  });

  static getStudentResults = asyncHandler(async (req, res) => {
    let studentId = req.params.studentId;

    if (
      req.user.roles.includes(ROLES.STUDENT) &&
      !req.user.roles.includes(ROLES.SUPER_ADMIN) &&
      !req.user.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !req.user.roles.includes(ROLES.TEACHER)
    ) {
      const student = await StudentsRepository.findByUserId(req.user.id);
      if (!student) {
        return ApiResponse.error(res, 'NOT_FOUND', 'Student profile not found for user account', 404);
      }
      studentId = student.id;
    }

    const results = await ResultsService.getStudentResults(studentId, req.user);
    return ApiResponse.success(res, results, 'Student examination results retrieved successfully');
  });
}

module.exports = ResultsController;
