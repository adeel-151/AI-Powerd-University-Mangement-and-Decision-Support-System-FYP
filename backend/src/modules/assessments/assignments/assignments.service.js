const AssignmentsRepository = require('./assignments.repository');
const SectionsRepository = require('../../university/sections/sections.repository');
const TeachersRepository = require('../../teachers/teachers.repository');
const StudentsRepository = require('../../students/students.repository');
const AuditService = require('../../../services/audit.service');
const { query } = require('../../../database/pool');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../../errors/app-error');
const { ROLES } = require('../../../constants/roles');

class AssignmentsService {
  static async listAssignments(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let targetStudentId = query.studentId;

    if (
      currentUser &&
      currentUser.roles &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (student) {
        targetStudentId = student.id;
      }
    }

    const [assignments, total] = await Promise.all([
      AssignmentsRepository.listAll({
        limit,
        offset,
        sectionId: query.sectionId,
        teacherId: query.teacherId,
        courseId: query.courseId,
        status: query.status,
        search: query.search,
        studentId: targetStudentId,
      }),
      AssignmentsRepository.countAll({
        sectionId: query.sectionId,
        teacherId: query.teacherId,
        courseId: query.courseId,
        status: query.status,
        search: query.search,
        studentId: targetStudentId,
      }),
    ]);

    return {
      assignments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getAssignmentById(id, currentUser) {
    const assignment = await AssignmentsRepository.findById(id);
    if (!assignment) {
      throw new NotFoundError(`Assignment with ID ${id} not found.`);
    }

    // If requested by student, attach their specific submission status
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (student) {
        const subSql = `SELECT * FROM submissions WHERE assignment_id = $1 AND student_id = $2`;
        const subRes = await query(subSql, [id, student.id]);
        return {
          ...assignment,
          mySubmission: subRes.rows[0] || null,
        };
      }
    }

    return assignment;
  }

  static async createAssignment(data, currentUser, req) {
    // 1. Verify section exists
    const section = await SectionsRepository.findById(data.sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${data.sectionId} not found.`);
    }

    // 2. Resolve teacher ID
    let teacherId = data.teacherId;
    if (!teacherId) {
      if (
        currentUser &&
        currentUser.roles.includes(ROLES.TEACHER) &&
        !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
        !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
      ) {
        const teacherProfile = await TeachersRepository.findByUserId(currentUser.id);
        if (!teacherProfile) {
          throw new NotFoundError('No faculty profile associated with authenticated account.');
        }
        teacherId = teacherProfile.id;
      } else {
        teacherId = section.teacherId;
      }
    }

    if (!teacherId) {
      throw new ValidationError('A designated teacher is required for publishing coursework.');
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(section.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only create assignments for sections you teach.');
      }
    }

    const created = await AssignmentsRepository.create({
      sectionId: data.sectionId,
      teacherId,
      title: data.title,
      description: data.description,
      dueDate: data.dueDate,
      maxMarks: data.maxMarks,
      attachmentUrl: data.attachmentUrl,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSIGNMENT_CREATE',
      resource: 'assignments',
      resourceId: created.id,
      details: {
        sectionId: data.sectionId,
        title: data.title,
        dueDate: data.dueDate,
        maxMarks: data.maxMarks,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return AssignmentsRepository.findById(created.id);
  }

  static async updateAssignment(id, data, currentUser, req) {
    const existing = await AssignmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Assignment with ID ${id} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to update assignments for your assigned classes.');
      }
    }

    const updated = await AssignmentsRepository.update(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSIGNMENT_UPDATE',
      resource: 'assignments',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return AssignmentsRepository.findById(id);
  }

  static async deleteAssignment(id, currentUser, req) {
    const existing = await AssignmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Assignment with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to delete your own assignments.');
      }
    }

    await AssignmentsRepository.delete(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ASSIGNMENT_DELETE',
      resource: 'assignments',
      resourceId: id,
      details: { title: existing.title, sectionId: existing.sectionId },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }

  static async getAssignmentSubmissions(id, currentUser) {
    const existing = await AssignmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Assignment with ID ${id} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only view submissions for sections you instruct.');
      }
    }

    return AssignmentsRepository.getSubmissionsByAssignment(id);
  }
}

module.exports = AssignmentsService;
