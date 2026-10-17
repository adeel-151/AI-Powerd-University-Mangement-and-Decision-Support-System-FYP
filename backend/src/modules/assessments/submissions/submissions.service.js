const SubmissionsRepository = require('./submissions.repository');
const AssignmentsRepository = require('../assignments/assignments.repository');
const EnrollmentsRepository = require('../../enrollments/enrollments.repository');
const StudentsRepository = require('../../students/students.repository');
const TeachersRepository = require('../../teachers/teachers.repository');
const AuditService = require('../../../services/audit.service');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../../errors/app-error');
const { ROLES } = require('../../../constants/roles');

class SubmissionsService {
  static async listSubmissions(query, currentUser) {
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

    const [submissions, total] = await Promise.all([
      SubmissionsRepository.listAll({
        limit,
        offset,
        assignmentId: query.assignmentId,
        studentId: targetStudentId,
        status: query.status,
      }),
      SubmissionsRepository.countAll({
        assignmentId: query.assignmentId,
        studentId: targetStudentId,
        status: query.status,
      }),
    ]);

    return {
      submissions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getSubmissionById(id, currentUser) {
    const submission = await SubmissionsRepository.findById(id);
    if (!submission) {
      throw new NotFoundError(`Submission with ID ${id} not found.`);
    }

    // Role check for student
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (submission.studentUserId !== currentUser.id) {
        throw new AuthorizationError('You can only view your own assignment submissions.');
      }
    }

    return submission;
  }

  static async submitWork(data, currentUser, req) {
    const assignment = await AssignmentsRepository.findById(data.assignmentId);
    if (!assignment) {
      throw new NotFoundError(`Assignment with ID ${data.assignmentId} not found.`);
    }

    // 1. Resolve student ID
    let studentId = data.studentId;
    if (!studentId || currentUser.roles.includes(ROLES.STUDENT)) {
      const studentProfile = await StudentsRepository.findByUserId(currentUser.id);
      if (!studentProfile) {
        throw new NotFoundError('No student profile found for user account.');
      }
      studentId = studentProfile.id;
    }

    // 2. Verify student is actively enrolled in this assignment's section
    const enrollment = await EnrollmentsRepository.findByStudentAndSection(studentId, assignment.sectionId);
    if (!enrollment || enrollment.status !== 'enrolled') {
      throw new ValidationError('You cannot submit coursework for a section in which you are not actively enrolled.');
    }

    // 3. Determine submission status (on-time vs late vs resubmission)
    const existing = await SubmissionsRepository.findByAssignmentAndStudent(data.assignmentId, studentId);
    const isPastDue = new Date() > new Date(assignment.dueDate);
    let status = 'submitted';

    if (existing) {
      status = isPastDue ? 'late' : 'resubmitted';
    } else if (isPastDue) {
      status = 'late';
    }

    // 4. Save submission
    const submission = await SubmissionsRepository.createOrUpdate({
      assignmentId: data.assignmentId,
      studentId,
      submissionText: data.submissionText,
      attachmentUrl: data.attachmentUrl,
      status,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSIGNMENT_SUBMIT',
      resource: 'submissions',
      resourceId: submission.id,
      details: {
        assignmentId: data.assignmentId,
        studentId,
        status,
        isPastDue,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return SubmissionsRepository.findById(submission.id);
  }

  static async gradeSubmission(id, gradeData, currentUser, req) {
    const submission = await SubmissionsRepository.findById(id);
    if (!submission) {
      throw new NotFoundError(`Submission with ID ${id} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(submission.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to grade submissions for courses you instruct.');
      }
    }

    // Validate marks against max marks
    if (gradeData.marksObtained > submission.assignmentMaxMarks) {
      throw new ValidationError(
        `Marks obtained (${gradeData.marksObtained}) cannot exceed assignment maximum marks (${submission.assignmentMaxMarks}).`
      );
    }

    // Resolve teacher ID
    let gradedBy = null;
    const teacherProfile = await TeachersRepository.findByUserId(currentUser.id);
    if (teacherProfile) {
      gradedBy = teacherProfile.id;
    }

    const graded = await SubmissionsRepository.gradeSubmission(id, {
      marksObtained: gradeData.marksObtained,
      feedback: gradeData.feedback,
      gradedBy,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'SUBMISSION_GRADED',
      resource: 'submissions',
      resourceId: id,
      details: {
        marksObtained: gradeData.marksObtained,
        maxMarks: submission.assignmentMaxMarks,
        gradedBy,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return SubmissionsRepository.findById(id);
  }
}

module.exports = SubmissionsService;
