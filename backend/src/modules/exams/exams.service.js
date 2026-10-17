const ExamsRepository = require('./exams.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const RoomsRepository = require('../university/rooms/rooms.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class ExamsService {
  static async listExams(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let isPublished = query.isPublished;

    // Students should only see published exams
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      isPublished = true;
    }

    const [exams, total] = await Promise.all([
      ExamsRepository.listAll({
        limit,
        offset,
        sectionId: query.sectionId,
        courseId: query.courseId,
        sessionId: query.sessionId,
        examType: query.examType,
        isPublished,
        search: query.search,
      }),
      ExamsRepository.countAll({
        sectionId: query.sectionId,
        courseId: query.courseId,
        sessionId: query.sessionId,
        examType: query.examType,
        isPublished,
        search: query.search,
      }),
    ]);

    return {
      exams,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getExamById(id, currentUser) {
    const exam = await ExamsRepository.findById(id);
    if (!exam) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    // Students cannot view unpublished draft exams
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (!exam.isPublished) {
        throw new AuthorizationError('This examination schedule is not yet published.');
      }
    }

    return exam;
  }

  static async createExam(data, currentUser, req) {
    const section = await SectionsRepository.findById(data.sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${data.sectionId} not found.`);
    }

    if (data.roomId) {
      const room = await RoomsRepository.findById(data.roomId);
      if (!room) {
        throw new NotFoundError(`Room with ID ${data.roomId} not found.`);
      }
    }

    if (data.endTime <= data.startTime) {
      throw new ValidationError('Exam end time must be later than start time.');
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(section.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to schedule exams for sections you teach.');
      }
    }

    const exam = await ExamsRepository.create(data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_SCHEDULE_CREATE',
      resource: 'exams',
      resourceId: exam.id,
      details: {
        sectionId: data.sectionId,
        examType: data.examType,
        title: data.title,
        examDate: data.examDate,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return ExamsRepository.findById(exam.id);
  }

  static async updateExam(id, data, currentUser, req) {
    const existing = await ExamsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    const startTime = data.startTime || existing.startTime;
    const endTime = data.endTime || existing.endTime;
    if (endTime <= startTime) {
      throw new ValidationError('Exam end time must be later than start time.');
    }

    if (data.roomId) {
      const room = await RoomsRepository.findById(data.roomId);
      if (!room) {
        throw new NotFoundError(`Room with ID ${data.roomId} not found.`);
      }
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only update exams for classes you instruct.');
      }
    }

    const updated = await ExamsRepository.update(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_SCHEDULE_UPDATE',
      resource: 'exams',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return ExamsRepository.findById(id);
  }

  static async setPublished(id, isPublished, currentUser, req) {
    const existing = await ExamsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only publish exams for sections you instruct.');
      }
    }

    const updated = await ExamsRepository.setPublished(id, isPublished);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_PUBLISH_STATUS',
      resource: 'exams',
      resourceId: id,
      details: { isPublished },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }

  static async deleteExam(id, currentUser, req) {
    const existing = await ExamsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only delete exams for your own sections.');
      }
    }

    await ExamsRepository.delete(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_SCHEDULE_DELETE',
      resource: 'exams',
      resourceId: id,
      details: { title: existing.title, sectionId: existing.sectionId },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }
}

module.exports = ExamsService;
