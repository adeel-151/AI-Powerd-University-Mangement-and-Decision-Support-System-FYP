const ExamsService = require('./exams.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class ExamsController {
  static listExams = asyncHandler(async (req, res) => {
    const result = await ExamsService.listExams(req.query, req.user);
    return ApiResponse.paginated(res, result.exams, result.pagination, 'Examination schedules retrieved successfully');
  });

  static getStats = asyncHandler(async (req, res) => {
    const stats = await ExamsService.getExamStats(req.query, req.user);
    return ApiResponse.success(res, stats, 'Examination telemetry metrics retrieved successfully');
  });

  static getMySchedule = asyncHandler(async (req, res) => {
    const schedule = await ExamsService.getStudentSchedule(req.user);
    return ApiResponse.success(res, schedule, 'Student examination schedule retrieved successfully');
  });

  static getAdmitCard = asyncHandler(async (req, res) => {
    const admitCard = await ExamsService.getStudentAdmitCard(req.user);
    return ApiResponse.success(res, admitCard, 'Official examination admit card generated successfully');
  });

  static checkClash = asyncHandler(async (req, res) => {
    const result = await ExamsService.checkClashes(req.body);
    return ApiResponse.success(res, result, 'Examination conflict evaluation completed');
  });

  static getExamById = asyncHandler(async (req, res) => {
    const exam = await ExamsService.getExamById(req.params.id, req.user);
    return ApiResponse.success(res, exam, 'Examination details retrieved successfully');
  });

  static createExam = asyncHandler(async (req, res) => {
    const exam = await ExamsService.createExam(req.body, req.user, req);
    return ApiResponse.created(res, exam, 'Examination scheduled successfully');
  });

  static updateExam = asyncHandler(async (req, res) => {
    const exam = await ExamsService.updateExam(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, exam, 'Examination updated successfully');
  });

  static setPublished = asyncHandler(async (req, res) => {
    const exam = await ExamsService.setPublished(req.params.id, req.body.isPublished, req.user, req);
    return ApiResponse.success(res, exam, 'Examination publication status updated');
  });

  static deleteExam = asyncHandler(async (req, res) => {
    const result = await ExamsService.deleteExam(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Examination schedule removed');
  });
}

module.exports = ExamsController;
