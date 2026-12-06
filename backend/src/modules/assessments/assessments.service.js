const AssessmentsRepository = require('./assessments.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const StudentsRepository = require('../students/students.repository');
const TeachersRepository = require('../teachers/teachers.repository');
const NotificationsService = require('../notifications/notifications.service');
const AuditService = require('../../services/audit.service');
const { query, withTransaction } = require('../../database/pool');
const { NotFoundError, ValidationError, AuthorizationError, ConflictError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class AssessmentsService {
  static async listAssessments(filters, currentUser) {
    const { sectionId, courseId, assessmentType, search, page = 1, limit = 20 } = filters;
    let { teacherId, status } = filters;
    const offset = (page - 1) * limit;

    // If teacher, can view own assessments or section assessments
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      const teacher = await TeachersRepository.findByUserId(currentUser.id);
      if (teacher && !teacherId && !sectionId) {
        teacherId = teacher.id;
      }
    }

    // If student, filter to enrolled sections only and attach attempt status
    let studentId = null;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      status = 'published'; // Students can only see published assessments
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (student) {
        studentId = student.id;
      }
    }

    const assessments = await AssessmentsRepository.listAssessments({
      sectionId,
      teacherId,
      courseId,
      studentId,
      assessmentType,
      status,
      search,
      limit,
      offset,
    });

    const total = await AssessmentsRepository.countAssessments({
      sectionId,
      teacherId,
      courseId,
      studentId,
      assessmentType,
      status,
      search,
    });

    return {
      assessments,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getAssessmentById(id, currentUser) {
    const assessment = await AssessmentsRepository.findById(id);
    if (!assessment) {
      throw new NotFoundError(`Assessment with ID ${id} not found.`);
    }

    const isStudent =
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER);

    let includeAnswers = true;
    let studentAttempt = null;

    if (isStudent) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (student) {
        studentAttempt = await AssessmentsRepository.findAttemptByStudent(id, student.id);
      }
      // If student hasn't submitted, or visibility is not immediate, mask correct answers!
      if (!studentAttempt || studentAttempt.status === 'in_progress') {
        includeAnswers = false;
      } else if (assessment.resultVisibility === 'manual') {
        includeAnswers = false;
      } else if (assessment.resultVisibility === 'after_deadline' && new Date() < new Date(assessment.dueDate)) {
        includeAnswers = false;
      }
    }

    const questions = await AssessmentsRepository.getAssessmentQuestions(id, { includeAnswers });

    return {
      ...assessment,
      questions,
      myAttempt: studentAttempt,
    };
  }

  static async createAssessment(data, currentUser, req) {
    // 1. Verify section
    const section = await SectionsRepository.findById(data.sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${data.sectionId} not found.`);
    }

    // 2. Resolve teacher
    let teacherId = data.teacherId;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      const teacher = await TeachersRepository.findByUserId(currentUser.id);
      if (!teacher) {
        throw new NotFoundError('No faculty profile associated with authenticated account.');
      }
      teacherId = teacher.id;
      if (section.teacherId && String(section.teacherId) !== String(teacherId)) {
        throw new AuthorizationError('You can only create assessments for your assigned sections.');
      }
    } else if (!teacherId) {
      teacherId = section.teacherId;
    }

    if (!teacherId) {
      throw new ValidationError('A designated teacher is required to create an assessment.');
    }

    const courseId = data.courseId || section.courseId;

    let createdAssessment;
    await withTransaction(async (client) => {
      createdAssessment = await AssessmentsRepository.createAssessment(
        {
          ...data,
          courseId,
          teacherId,
        },
        client
      );

      if (data.questions && data.questions.length > 0) {
        await AssessmentsRepository.insertAssessmentQuestions(createdAssessment.id, data.questions, client);
      }
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSESSMENT_CREATE',
      resource: 'assessments',
      resourceId: createdAssessment.id,
      details: {
        title: data.title,
        assessmentType: data.assessmentType,
        sectionId: data.sectionId,
        totalQuestions: data.questions?.length || 0,
        totalMarks: data.totalMarks,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    const finalAssessment = await AssessmentsRepository.findById(createdAssessment.id);
    if (finalAssessment && (finalAssessment.status === 'published' || data.status === 'published')) {
      try {
        const enrolledRes = await query(
          `SELECT st.user_id FROM enrollments e
           JOIN students st ON st.id = e.student_id
           WHERE e.section_id = $1`,
          [data.sectionId]
        );
        for (const row of enrolledRes.rows) {
          await NotificationsService.createNotification({
            userId: row.user_id,
            title: `New ${data.assessmentType === 'quiz' ? 'Quiz' : 'Assignment'}: ${data.title}`,
            message: `New assessment "${data.title}" has been published for ${section.courseCode || 'your section'}. Total marks: ${data.totalMarks}.`,
            type: 'assignment_due',
            link: '/student/assessments',
          });
        }
      } catch (_notifErr) {
        // Safe fallback
      }
    }

    return finalAssessment;
  }

  static async updateAssessment(id, data, currentUser, req) {
    const existing = await AssessmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Assessment with ID ${id} not found.`);
    }

    // Check teacher permission
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to edit your own assessments.');
      }
    }

    await withTransaction(async (client) => {
      await AssessmentsRepository.updateAssessment(id, data, client);

      if (data.questions) {
        await AssessmentsRepository.deleteAssessmentQuestions(id, client);
        if (data.questions.length > 0) {
          await AssessmentsRepository.insertAssessmentQuestions(id, data.questions, client);
        }
      }
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSESSMENT_UPDATE',
      resource: 'assessments',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return AssessmentsRepository.findById(id);
  }

  static async deleteAssessment(id, currentUser, req) {
    const existing = await AssessmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Assessment with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only delete your own assessments.');
      }
    }

    await AssessmentsRepository.deleteAssessment(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSESSMENT_DELETE',
      resource: 'assessments',
      resourceId: id,
      details: { title: existing.title, sectionId: existing.sectionId },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }

  // ==========================================
  // Student Quiz Taking Engine
  // ==========================================

  static async startAttempt(assessmentId, currentUser, req) {
    const assessment = await AssessmentsRepository.findById(assessmentId);
    if (!assessment) {
      throw new NotFoundError(`Assessment with ID ${assessmentId} not found.`);
    }

    if (assessment.status !== 'published') {
      throw new ValidationError('This assessment is not currently open for student attempts.');
    }

    const now = new Date();
    if (assessment.startTime && now < new Date(assessment.startTime)) {
      throw new ValidationError(`This quiz is scheduled to open on ${new Date(assessment.startTime).toLocaleString()}.`);
    }

    if (now > new Date(assessment.dueDate) && !assessment.allowLateSubmissions) {
      throw new ValidationError('The submission deadline for this assessment has expired.');
    }

    // Resolve student
    const student = await StudentsRepository.findByUserId(currentUser.id);
    if (!student) {
      throw new AuthorizationError('No enrolled student profile associated with this account.');
    }

    // Check previous attempts
    const existingAttempt = await AssessmentsRepository.findAttemptByStudent(assessmentId, student.id, 1);
    if (existingAttempt) {
      if (existingAttempt.status === 'in_progress' && !existingAttempt.isExpired) {
        // Resume active attempt
        const questions = await AssessmentsRepository.getAssessmentQuestions(assessmentId, { includeAnswers: false });
        return {
          attempt: existingAttempt,
          questions,
          isResumed: true,
        };
      } else if (existingAttempt.status !== 'in_progress') {
        throw new ConflictError('You have already submitted your attempt for this assessment.');
      } else if (existingAttempt.isExpired) {
        // Auto-finalize expired attempt
        await AssessmentsRepository.submitAndAutoGradeAttempt(existingAttempt.id);
        throw new ValidationError('Your attempt duration has expired and has been automatically submitted.');
      }
    }

    // Create fresh attempt
    const attempt = await AssessmentsRepository.createAttempt({
      assessmentId,
      studentId: student.id,
      attemptNumber: 1,
      durationMinutes: assessment.durationMinutes || 15,
      totalMarks: assessment.totalMarks || 10,
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    await AuditService.log({
      userId: currentUser.id,
      action: 'ASSESSMENT_ATTEMPT_START',
      resource: 'assessment_attempts',
      resourceId: attempt.id,
      details: { assessmentId, studentId: student.id, expiresAt: attempt.expiresAt },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    const questions = await AssessmentsRepository.getAssessmentQuestions(assessmentId, { includeAnswers: false });

    return {
      attempt,
      questions,
      isResumed: false,
    };
  }

  static async saveAttemptAnswers(assessmentId, answers, currentUser) {
    const student = await StudentsRepository.findByUserId(currentUser.id);
    if (!student) throw new AuthorizationError('Student profile not found.');

    const attempt = await AssessmentsRepository.findAttemptByStudent(assessmentId, student.id, 1);
    if (!attempt) throw new NotFoundError('No active attempt found for this assessment.');

    if (attempt.status !== 'in_progress') {
      throw new ValidationError('This attempt has already been submitted.');
    }

    if (attempt.isExpired) {
      await AssessmentsRepository.submitAndAutoGradeAttempt(attempt.id);
      throw new ValidationError('Your test time has expired. Attempt finalized.');
    }

    await AssessmentsRepository.upsertStudentAnswers(attempt.id, student.id, answers);
    return { success: true, savedCount: answers.length };
  }

  static async submitAttempt(assessmentId, answers, currentUser, req) {
    const student = await StudentsRepository.findByUserId(currentUser.id);
    if (!student) throw new AuthorizationError('Student profile not found.');

    const attempt = await AssessmentsRepository.findAttemptByStudent(assessmentId, student.id, 1);
    if (!attempt) throw new NotFoundError('No active attempt found for this assessment.');

    if (attempt.status !== 'in_progress') {
      throw new ValidationError('This attempt has already been finalized and graded.');
    }

    // Save final batch of answers
    if (answers && answers.length > 0) {
      await AssessmentsRepository.upsertStudentAnswers(attempt.id, student.id, answers);
    }

    // Execute automatic grading
    const finalized = await AssessmentsRepository.submitAndAutoGradeAttempt(attempt.id);

    await AuditService.log({
      userId: currentUser.id,
      action: 'ASSESSMENT_ATTEMPT_SUBMIT',
      resource: 'assessment_attempts',
      resourceId: attempt.id,
      details: {
        scoreObtained: finalized.scoreObtained,
        totalMarks: finalized.totalMarks,
        percentage: finalized.percentage,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return finalized;
  }

  static async getAttemptResults(attemptId, currentUser) {
    const isStudent =
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER);

    let includeExplanations = true;
    if (isStudent) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      const attempt = await AssessmentsRepository.getAttemptResults(attemptId, { includeExplanations: false });
      if (!attempt || String(attempt.studentId) !== String(student.id)) {
        throw new AuthorizationError('You are only authorized to view your own attempt results.');
      }
      if (attempt.resultVisibility === 'manual') {
        includeExplanations = false;
      }
    }

    const results = await AssessmentsRepository.getAttemptResults(attemptId, { includeExplanations });
    return results;
  }

  // ==========================================
  // Grading & Gradebook Operations
  // ==========================================

  static async getSubmissionsOverview(assessmentId) {
    const overview = await AssessmentsRepository.getSubmissionsOverview(assessmentId);
    if (!overview) {
      throw new NotFoundError(`Assessment with ID ${assessmentId} not found.`);
    }
    return overview;
  }

  static async getSectionGradebook(sectionId) {
    const gradebook = await AssessmentsRepository.getSectionGradebook(sectionId);
    if (!gradebook) {
      throw new NotFoundError(`Section with ID ${sectionId} not found.`);
    }
    return gradebook;
  }

  static async updateGradebookWeights(sectionId, weights, currentUser, req) {
    const updated = await AssessmentsRepository.upsertGradebookWeights(sectionId, weights);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'GRADEBOOK_WEIGHTS_UPDATE',
      resource: 'gradebook_weights',
      resourceId: sectionId,
      details: weights,
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }

  // ==========================================
  // Real-Time Anti-Cheat & Proctoring Engine
  // ==========================================

  static async recordViolation(attemptId, payload, currentUser, req) {
    let studentId = null;
    if (currentUser.roles.includes(ROLES.STUDENT)) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (!student) {
        throw new NotFoundError('Student profile not found for active user.');
      }
      studentId = student.id;
    } else {
      const attempt = await AssessmentsRepository.getAttemptById(attemptId);
      if (!attempt) throw new NotFoundError('Attempt not found.');
      studentId = attempt.studentId;
    }

    const result = await AssessmentsRepository.recordAttemptViolation(attemptId, studentId, payload);

    if (result.terminated) {
      await AuditService.log({
        userId: currentUser ? currentUser.id : null,
        action: 'ASSESSMENT_CHEATING_AUTO_TERMINATED',
        resource: 'assessment_attempts',
        resourceId: attemptId,
        details: {
          violationType: payload.violationType,
          totalViolations: result.violationCount,
          reason: result.reason,
        },
        ipAddress: req ? req.ip : null,
        userAgent: req ? req.headers['user-agent'] : null,
      });
    }

    return result;
  }

  static async getAssessmentAntiCheatRecords(assessmentId) {
    const records = await AssessmentsRepository.getAssessmentAntiCheatRecords(assessmentId);
    if (!records) {
      throw new NotFoundError(`Assessment with ID ${assessmentId} not found.`);
    }
    return records;
  }

  static async overrideAntiCheat(attemptId, payload, currentUser, req) {
    const updated = await AssessmentsRepository.overrideAttemptAntiCheat(attemptId, payload);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSESSMENT_ANTI_CHEAT_OVERRIDE',
      resource: 'assessment_attempts',
      resourceId: attemptId,
      details: payload,
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }
  static async submitAssignment(id, data, currentUser, req) {
    const assessment = await AssessmentsRepository.findById(id);
    if (!assessment) {
      throw new NotFoundError(`Assessment with ID ${id} not found.`);
    }
    if (assessment.status !== 'published') {
      throw new ValidationError('This assessment is not currently open for submissions.');
    }

    const student = await StudentsRepository.findByUserId(currentUser.id);
    if (!student) {
      throw new NotFoundError('No student profile associated with authenticated account.');
    }

    const enrollmentCheck = await query(
      `SELECT id FROM enrollments WHERE student_id = $1 AND section_id = $2 AND status = 'enrolled' LIMIT 1`,
      [student.id, assessment.sectionId]
    );
    if (enrollmentCheck.rows.length === 0) {
      throw new AuthorizationError('You are not enrolled in the section for this assessment.');
    }

    if (!assessment.allowLateSubmissions && new Date() > new Date(assessment.dueDate)) {
      throw new ValidationError('Submission deadline has passed for this assessment.');
    }

    const attempt = await AssessmentsRepository.upsertAssignmentSubmission({
      assessment,
      studentId: student.id,
      submissionText: data.submissionText,
      attachmentUrl: data.attachmentUrl,
      ipAddress: req?.ip,
      userAgent: req?.get?.('user-agent'),
    });

    await AuditService.log({
      actorId: currentUser.id,
      action: 'SUBMIT_ASSIGNMENT_ASSESSMENT',
      entityType: 'assessment_attempt',
      entityId: attempt.id,
      meta: { assessmentId: assessment.id, studentId: student.id },
      req,
    });

    return attempt;
  }
}

module.exports = AssessmentsService;
