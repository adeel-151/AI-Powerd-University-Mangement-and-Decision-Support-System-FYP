const ResultsRepository = require('./results.repository');
const ExamsRepository = require('../exams/exams.repository');
const EnrollmentsRepository = require('../enrollments/enrollments.repository');
const StudentsRepository = require('../students/students.repository');
const AuditService = require('../../services/audit.service');
const { SettingsService } = require('../system/settings.service');
const { withTransaction } = require('../../database/transaction');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

function calculateGradeLetter(marksObtained, totalMarks, gradingConfig = null) {
  return SettingsService.computeGradeFromScale(marksObtained, totalMarks, gradingConfig);
}

class ResultsService {
  static async listResults(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let targetStudentId = query.studentId;

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (!student) {
        throw new NotFoundError('No student profile associated with authenticated account.');
      }
      targetStudentId = student.id;
    }

    const [results, total] = await Promise.all([
      ResultsRepository.listAll({
        limit,
        offset,
        examId: query.examId,
        studentId: targetStudentId,
        sectionId: query.sectionId,
      }),
      ResultsRepository.countAll({
        examId: query.examId,
        studentId: targetStudentId,
        sectionId: query.sectionId,
      }),
    ]);

    return {
      results,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getResultById(id, currentUser) {
    const result = await ResultsRepository.findById(id);
    if (!result) {
      throw new NotFoundError(`Exam result with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (result.studentUserId !== currentUser.id) {
        throw new AuthorizationError('You can only view your own examination marks.');
      }
    }

    return result;
  }

  static async recordResult(data, currentUser, req) {
    const exam = await ExamsRepository.findById(data.examId);
    if (!exam) {
      throw new NotFoundError(`Exam with ID ${data.examId} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(exam.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only record marks for exams in your assigned sections.');
      }
    }

    // Validate score limit
    if (data.marksObtained > exam.totalMarks) {
      throw new ValidationError(
        `Marks obtained (${data.marksObtained}) cannot exceed exam total marks (${exam.totalMarks}).`
      );
    }

    // Verify student is enrolled in this section
    const enrollment = await EnrollmentsRepository.findByStudentAndSection(data.studentId, exam.sectionId);
    if (!enrollment || enrollment.status !== 'enrolled') {
      throw new ValidationError('Student is not actively enrolled in the section for this examination.');
    }

    const gradingConfig = data.gradeLetter ? null : await SettingsService.getGradingScale();
    const gradeLetter = data.gradeLetter || calculateGradeLetter(data.marksObtained, exam.totalMarks, gradingConfig);

    const saved = await ResultsRepository.upsertResult({
      examId: data.examId,
      studentId: data.studentId,
      marksObtained: data.marksObtained,
      gradeLetter,
      remarks: data.remarks,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_RESULT_RECORDED',
      resource: 'results',
      resourceId: saved.id,
      details: {
        examId: data.examId,
        studentId: data.studentId,
        marksObtained: data.marksObtained,
        gradeLetter,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return ResultsRepository.findById(saved.id);
  }

  static async bulkRecordResults(examId, resultsList, currentUser, req) {
    const exam = await ExamsRepository.findById(examId);
    if (!exam) {
      throw new NotFoundError(`Exam with ID ${examId} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(exam.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to grade exams for courses you instruct.');
      }
    }

    const gradingConfig = await SettingsService.getGradingScale();
    const savedResults = [];
    await withTransaction(async (client) => {
      for (const item of resultsList) {
        if (item.marksObtained > exam.totalMarks) {
          throw new ValidationError(
            `Marks obtained (${item.marksObtained}) for student ID ${item.studentId} exceeds exam maximum (${exam.totalMarks}).`
          );
        }

        const gradeLetter = item.gradeLetter || calculateGradeLetter(item.marksObtained, exam.totalMarks, gradingConfig);

        const saved = await ResultsRepository.upsertResult(
          {
            examId,
            studentId: item.studentId,
            marksObtained: item.marksObtained,
            gradeLetter,
            remarks: item.remarks,
          },
          client
        );
        savedResults.push(saved);
      }
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'BULK_EXAM_RESULTS_RECORDED',
      resource: 'results',
      resourceId: examId,
      details: { totalRecorded: savedResults.length },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return savedResults;
  }

  static async updateResult(id, data, currentUser, req) {
    const existing = await ResultsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam result with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only update marks for exams in your assigned sections.');
      }
    }

    if (data.marksObtained !== undefined && data.marksObtained > existing.totalMarks) {
      throw new ValidationError(
        `Marks obtained (${data.marksObtained}) cannot exceed exam total marks (${existing.totalMarks}).`
      );
    }

    let gradeLetter = data.gradeLetter;
    if (data.marksObtained !== undefined && !gradeLetter) {
      const gradingConfig = await SettingsService.getGradingScale();
      gradeLetter = calculateGradeLetter(data.marksObtained, existing.totalMarks, gradingConfig);
    }

    await ResultsRepository.update(id, {
      marksObtained: data.marksObtained,
      gradeLetter,
      remarks: data.remarks,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_RESULT_UPDATE',
      resource: 'results',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return ResultsRepository.findById(id);
  }

  static async getExamSummary(examId) {
    const exam = await ExamsRepository.findById(examId);
    if (!exam) {
      throw new NotFoundError(`Exam with ID ${examId} not found.`);
    }
    return ResultsRepository.getExamSummary(examId);
  }

  static async getStudentResults(studentId, currentUser) {
    const student = await StudentsRepository.findById(studentId);
    if (!student) {
      throw new NotFoundError(`Student with ID ${studentId} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (String(student.userId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only view your own examination results.');
      }
    }

    return ResultsRepository.getStudentResults(studentId);
  }
}

module.exports = ResultsService;
