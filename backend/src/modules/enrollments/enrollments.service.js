const EnrollmentsRepository = require('./enrollments.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const StudentsRepository = require('../students/students.repository');
const AuditService = require('../../services/audit.service');
const { withTransaction } = require('../../database/transaction');
const { NotFoundError, ConflictError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

function getGradeFromScore(score) {
  if (score >= 90) return { grade: 'A+', gradePoints: 4.00 };
  if (score >= 85) return { grade: 'A', gradePoints: 4.00 };
  if (score >= 80) return { grade: 'A-', gradePoints: 3.67 };
  if (score >= 75) return { grade: 'B+', gradePoints: 3.33 };
  if (score >= 70) return { grade: 'B', gradePoints: 3.00 };
  if (score >= 65) return { grade: 'B-', gradePoints: 2.67 };
  if (score >= 60) return { grade: 'C+', gradePoints: 2.33 };
  if (score >= 55) return { grade: 'C', gradePoints: 2.00 };
  if (score >= 50) return { grade: 'C-', gradePoints: 1.67 };
  if (score >= 45) return { grade: 'D+', gradePoints: 1.33 };
  if (score >= 40) return { grade: 'D', gradePoints: 1.00 };
  return { grade: 'F', gradePoints: 0.00 };
}

class EnrollmentsService {
  static async listEnrollments(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let targetStudentId = query.studentId;

    // Boundary for student role: can only view own enrollments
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

    const [enrollments, total] = await Promise.all([
      EnrollmentsRepository.listAll({
        limit,
        offset,
        studentId: targetStudentId,
        sectionId: query.sectionId,
        courseId: query.courseId,
        sessionId: query.sessionId,
        status: query.status,
        departmentId: query.departmentId,
      }),
      EnrollmentsRepository.countAll({
        studentId: targetStudentId,
        sectionId: query.sectionId,
        courseId: query.courseId,
        sessionId: query.sessionId,
        status: query.status,
        departmentId: query.departmentId,
      }),
    ]);

    return {
      enrollments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getEnrollmentById(id, currentUser) {
    const enrollment = await EnrollmentsRepository.findById(id);
    if (!enrollment) {
      throw new NotFoundError(`Enrollment with ID ${id} not found.`);
    }

    // Role check for student
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (enrollment.studentUserId !== currentUser.id) {
        throw new AuthorizationError('You are only authorized to view your own enrollment details.');
      }
    }

    return enrollment;
  }

  static async enrollStudent(studentId, sectionId, currentUser, req) {
    // 1. Verify student exists and is active
    const student = await StudentsRepository.findById(studentId);
    if (!student) {
      throw new NotFoundError(`Student with ID ${studentId} not found.`);
    }
    if (student.status !== 'active') {
      throw new ValidationError(`Student is currently ${student.status} and cannot be enrolled in courses.`);
    }

    // 2. Verify section exists and is open
    const section = await SectionsRepository.findById(sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${sectionId} not found.`);
    }
    if (section.status !== 'open') {
      throw new ValidationError(`Section ${section.sectionName} is ${section.status} and not accepting registrations.`);
    }

    // 3. Check section capacity
    const currentEnrolled = await EnrollmentsRepository.countActiveBySection(sectionId);
    if (currentEnrolled >= section.maxCapacity) {
      throw new ConflictError(`Section ${section.sectionName} has reached its maximum capacity of ${section.maxCapacity} students.`);
    }

    // 4. Check for duplicate section enrollment
    const existingEnrollment = await EnrollmentsRepository.findByStudentAndSection(studentId, sectionId);
    if (existingEnrollment && existingEnrollment.status === 'enrolled') {
      throw new ConflictError('Student is already actively enrolled in this section.');
    }

    // 5. Check course prerequisites
    const unmetPrereqs = await EnrollmentsRepository.checkUnmetPrerequisites(studentId, section.courseId);
    if (unmetPrereqs.length > 0) {
      const prereqCodes = unmetPrereqs.map((p) => `${p.courseCode} (${p.title})`).join(', ');
      throw new ValidationError(`Cannot enroll: Student has not satisfied prerequisite course(s): ${prereqCodes}`);
    }

    // 6. Create enrollment (triggers will catch duplicate session enrollment if any)
    const enrollment = await EnrollmentsRepository.create({ studentId, sectionId, status: 'enrolled' });

    // 7. Audit log
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_ENROLL',
      resource: 'enrollments',
      resourceId: enrollment.id,
      details: {
        studentId,
        sectionId,
        courseCode: section.courseCode,
        sectionName: section.sectionName,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return EnrollmentsRepository.findById(enrollment.id);
  }

  static async bulkEnrollStudents(sectionId, studentIds, currentUser, req) {
    const section = await SectionsRepository.findById(sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${sectionId} not found.`);
    }

    const currentEnrolled = await EnrollmentsRepository.countActiveBySection(sectionId);
    const availableCapacity = section.maxCapacity - currentEnrolled;

    if (studentIds.length > availableCapacity) {
      throw new ValidationError(
        `Cannot enroll ${studentIds.length} students. Only ${availableCapacity} seats remaining in section ${section.sectionName}.`
      );
    }

    const results = {
      sectionId,
      requestedCount: studentIds.length,
      successful: [],
      failed: [],
    };

    await withTransaction(async (client) => {
      for (const studentId of studentIds) {
        try {
          const student = await StudentsRepository.findById(studentId);
          if (!student || student.status !== 'active') {
            results.failed.push({ studentId, reason: 'Student not found or inactive' });
            continue;
          }

          const unmetPrereqs = await EnrollmentsRepository.checkUnmetPrerequisites(studentId, section.courseId);
          if (unmetPrereqs.length > 0) {
            results.failed.push({
              studentId,
              reason: `Unmet prerequisites: ${unmetPrereqs.map((p) => p.courseCode).join(', ')}`,
            });
            continue;
          }

          const created = await EnrollmentsRepository.create({ studentId, sectionId, status: 'enrolled' }, client);
          results.successful.push({ studentId, enrollmentId: created.id });
        } catch (err) {
          results.failed.push({ studentId, reason: err.message });
        }
      }
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'BULK_STUDENT_ENROLL',
      resource: 'enrollments',
      resourceId: sectionId,
      details: {
        totalEnrolled: results.successful.length,
        totalFailed: results.failed.length,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return results;
  }

  static async dropEnrollment(id, reason, currentUser, req) {
    const enrollment = await EnrollmentsRepository.findById(id);
    if (!enrollment) {
      throw new NotFoundError(`Enrollment with ID ${id} not found.`);
    }

    // Role check
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (enrollment.studentUserId !== currentUser.id) {
        throw new AuthorizationError('You can only drop your own course enrollments.');
      }
    }

    if (enrollment.status === 'dropped' || enrollment.status === 'withdrawn') {
      throw new ValidationError(`Enrollment is already ${enrollment.status}.`);
    }

    const updated = await EnrollmentsRepository.updateStatus(id, 'dropped');

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_DROP_COURSE',
      resource: 'enrollments',
      resourceId: id,
      details: { studentId: enrollment.studentId, sectionId: enrollment.sectionId, reason },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }

  static async gradeEnrollment(id, gradeData, currentUser, req) {
    const enrollment = await EnrollmentsRepository.findById(id);
    if (!enrollment) {
      throw new NotFoundError(`Enrollment with ID ${id} not found.`);
    }

    // Teacher authorization: teacher can only grade sections they are assigned to
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(enrollment.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to grade students enrolled in your own sections.');
      }
    }

    const { finalNumericScore } = gradeData;
    let { grade, gradePoints } = gradeData;

    // Auto-calculate grade and grade points if not explicitly overridden
    if (!grade || gradePoints === undefined) {
      const calculated = getGradeFromScore(finalNumericScore);
      grade = grade || calculated.grade;
      gradePoints = gradePoints !== undefined ? gradePoints : calculated.gradePoints;
    }

    let updatedEnrollment;
    await withTransaction(async (client) => {
      updatedEnrollment = await EnrollmentsRepository.recordGrade(
        id,
        { finalNumericScore, grade, gradePoints, status: 'completed' },
        client
      );
      // Automatically recalculate student's updated cumulative GPA
      await EnrollmentsRepository.recalculateStudentCGPA(enrollment.studentId, client);
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'COURSE_GRADE_RECORDED',
      resource: 'enrollments',
      resourceId: id,
      details: {
        studentId: enrollment.studentId,
        courseCode: enrollment.courseCode,
        finalNumericScore,
        grade,
        gradePoints,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updatedEnrollment;
  }

  static getGradeFromScore(score) {
    return getGradeFromScore(score);
  }
}

module.exports = EnrollmentsService;

