const EnrollmentsService = require('./enrollments.service');
const StudentsRepository = require('../students/students.repository');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');
const { ROLES } = require('../../constants/roles');

class EnrollmentsController {
  static listEnrollments = asyncHandler(async (req, res) => {
    const result = await EnrollmentsService.listEnrollments(req.query, req.user);
    return ApiResponse.paginated(res, result.enrollments, result.pagination, 'Enrollments retrieved successfully');
  });

  static getEnrollmentById = asyncHandler(async (req, res) => {
    const enrollment = await EnrollmentsService.getEnrollmentById(req.params.id, req.user);
    return ApiResponse.success(res, enrollment, 'Enrollment details retrieved successfully');
  });

  static enrollStudent = asyncHandler(async (req, res) => {
    let studentId = req.body.studentId;

    // If student self-enrolling, enforce student's own ID
    if (
      req.user.roles.includes(ROLES.STUDENT) &&
      !req.user.roles.includes(ROLES.SUPER_ADMIN) &&
      !req.user.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      const studentProfile = await StudentsRepository.findByUserId(req.user.id);
      if (!studentProfile) {
        return ApiResponse.error(res, 'Student profile not found for user account', 404);
      }
      studentId = studentProfile.id;
    }

    const enrollment = await EnrollmentsService.enrollStudent(
      studentId,
      req.body.sectionId,
      req.user,
      req
    );
    return ApiResponse.created(res, enrollment, 'Student enrolled in section successfully');
  });

  static bulkEnrollStudents = asyncHandler(async (req, res) => {
    const result = await EnrollmentsService.bulkEnrollStudents(
      req.body.sectionId,
      req.body.studentIds,
      req.user,
      req
    );
    return ApiResponse.success(res, result, 'Bulk enrollment processed');
  });

  static dropEnrollment = asyncHandler(async (req, res) => {
    const dropped = await EnrollmentsService.dropEnrollment(
      req.params.id,
      req.body.reason,
      req.user,
      req
    );
    return ApiResponse.success(res, dropped, 'Course enrollment dropped successfully');
  });

  static gradeEnrollment = asyncHandler(async (req, res) => {
    const graded = await EnrollmentsService.gradeEnrollment(
      req.params.id,
      req.body,
      req.user,
      req
    );
    return ApiResponse.success(res, graded, 'Course grade recorded and CGPA recalculated successfully');
  });
}

module.exports = EnrollmentsController;
