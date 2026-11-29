const QuestionsRepository = require('./questions.repository');
const CoursesRepository = require('../../university/courses/courses.repository');
const TeachersRepository = require('../../teachers/teachers.repository');
const AuditService = require('../../../services/audit.service');
const { NotFoundError, AuthorizationError } = require('../../../errors/app-error');
const { ROLES } = require('../../../constants/roles');

class QuestionsService {
  static async listQuestions(query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [questions, total] = await Promise.all([
      QuestionsRepository.listAll({
        limit,
        offset,
        courseId: query.courseId,
        bloomTaxonomyLevel: query.bloomTaxonomyLevel,
        difficulty: query.difficulty,
        questionType: query.questionType,
        approvalStatus: query.approvalStatus,
        isAiGenerated: query.isAiGenerated,
        search: query.search,
      }),
      QuestionsRepository.countAll({
        courseId: query.courseId,
        bloomTaxonomyLevel: query.bloomTaxonomyLevel,
        difficulty: query.difficulty,
        questionType: query.questionType,
        approvalStatus: query.approvalStatus,
        isAiGenerated: query.isAiGenerated,
        search: query.search,
      }),
    ]);

    return {
      questions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getQuestionById(id) {
    const question = await QuestionsRepository.findById(id);
    if (!question) {
      throw new NotFoundError(`Question with ID ${id} not found.`);
    }
    return question;
  }

  static async createQuestion(data, currentUser, req) {
    const course = await CoursesRepository.findById(data.courseId);
    if (!course) {
      throw new NotFoundError(`Course with ID ${data.courseId} not found.`);
    }

    let creatorId = data.creatorId;
    if (!creatorId && currentUser) {
      const teacherProfile = await TeachersRepository.findByUserId(currentUser.id);
      if (teacherProfile) {
        creatorId = teacherProfile.id;
      }
    }

    const resolvedApprovalStatus =
      data.approvalStatus || (data.isAiGenerated ? 'pending_review' : 'approved');

    const created = await QuestionsRepository.create({
      ...data,
      approvalStatus: resolvedApprovalStatus,
      creatorId,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'QUESTION_CREATE',
      resource: 'questions',
      resourceId: created.id,
      details: {
        courseId: data.courseId,
        bloomLevel: data.bloomTaxonomyLevel,
        difficulty: data.difficulty,
        isAiGenerated: data.isAiGenerated,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return QuestionsRepository.findById(created.id);
  }

  static async updateQuestion(id, data, currentUser, req) {
    const existing = await QuestionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Question with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (existing.creatorUserId !== currentUser.id) {
        throw new AuthorizationError('You can only update questions you authored.');
      }
    }

    await QuestionsRepository.update(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'QUESTION_UPDATE',
      resource: 'questions',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return QuestionsRepository.findById(id);
  }

  static async approveQuestion(id, approvalStatus, reviewNotes, currentUser, req) {
    const existing = await QuestionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Question with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (existing.creatorUserId && String(existing.creatorUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('Teachers can only review and approve their own draft questions.');
      }
    }

    await QuestionsRepository.updateApprovalStatus(id, approvalStatus);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'QUESTION_APPROVAL_UPDATE',
      resource: 'questions',
      resourceId: id,
      details: { approvalStatus, reviewNotes },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return QuestionsRepository.findById(id);
  }

  static async deleteQuestion(id, currentUser, req) {
    const existing = await QuestionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Question with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (existing.creatorUserId !== currentUser.id) {
        throw new AuthorizationError('You can only delete questions you authored.');
      }
    }

    await QuestionsRepository.delete(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'QUESTION_DELETE',
      resource: 'questions',
      resourceId: id,
      details: { courseId: existing.courseId },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }
}

module.exports = QuestionsService;
