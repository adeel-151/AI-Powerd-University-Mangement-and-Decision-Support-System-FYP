const AttendanceService = require('./attendance.service');
const StudentsRepository = require('../students/students.repository');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { ROLES } = require('../../constants/roles');

class AttendanceController {
  static listSessions = asyncHandler(async (req, res) => {
    const result = await AttendanceService.listSessions(req.query);
    return ApiResponse.paginated(res, result.sessions, result.pagination, 'Attendance sessions retrieved successfully');
  });

  static getSessionById = asyncHandler(async (req, res) => {
    const session = await AttendanceService.getSessionById(req.params.id);
    return ApiResponse.success(res, session, 'Attendance session and roll call details retrieved');
  });

  static createSession = asyncHandler(async (req, res) => {
    const session = await AttendanceService.createSession(req.body, req.user, req);
    return ApiResponse.created(res, session, 'Attendance session created successfully');
  });

  static updateSession = asyncHandler(async (req, res) => {
    const session = await AttendanceService.updateSession(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, session, 'Attendance session updated successfully');
  });

  static deleteSession = asyncHandler(async (req, res) => {
    const result = await AttendanceService.deleteSession(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Attendance session deleted successfully');
  });

  static submitRecords = asyncHandler(async (req, res) => {
    const records = await AttendanceService.submitAttendanceRecords(
      req.params.id,
      req.body,
      req.user,
      req
    );
    return ApiResponse.success(res, records, 'Attendance roll call records saved successfully');
  });

  static getSessionSheet = asyncHandler(async (req, res) => {
    const sheet = await AttendanceService.getSessionSheet(req.params.id, req.user);
    return ApiResponse.success(res, sheet, 'Session attendance register sheet retrieved successfully');
  });

  static getDailySectionReport = asyncHandler(async (req, res) => {
    const date = req.query.date || new Date().toISOString().split('T')[0];
    const report = await AttendanceService.getDailySectionReport(req.params.sectionId, date, req.user);
    return ApiResponse.success(res, report, 'Daily section attendance report retrieved successfully');
  });

  static getSectionSummary = asyncHandler(async (req, res) => {
    const summary = await AttendanceService.getSectionAttendanceSummary(req.params.sectionId);
    return ApiResponse.success(res, summary, 'Section attendance summary retrieved successfully');
  });

  static getStudentSummary = asyncHandler(async (req, res) => {
    let studentId = req.params.studentId;

    if (
      req.user.roles.includes(ROLES.STUDENT) &&
      !req.user.roles.includes(ROLES.SUPER_ADMIN) &&
      !req.user.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !req.user.roles.includes(ROLES.TEACHER)
    ) {
      const studentProfile = await StudentsRepository.findByUserId(req.user.id);
      if (!studentProfile) {
        return ApiResponse.error(res, 'Student profile not found for user account', 404);
      }
      studentId = studentProfile.id;
    }

    const summary = await AttendanceService.getStudentAttendanceSummary(
      studentId,
      req.query.sessionId,
      req.user
    );
    return ApiResponse.success(res, summary, 'Student attendance summary retrieved successfully');
  });
}

module.exports = AttendanceController;
