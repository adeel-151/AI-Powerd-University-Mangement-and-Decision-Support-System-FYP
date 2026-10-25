const SectionsRepository = require('./sections.repository');
const CoursesRepository = require('../courses/courses.repository');
const AcademicSessionsRepository = require('../../academic-sessions/academic-sessions.repository');
const { NotFoundError, ConflictError } = require('../../../errors/app-error');
const { getPaginationParams, buildPaginationMeta } = require('../../../utils/pagination');
const AuditService = require('../../../services/audit.service');

class SectionsService {
  static async listSections(queryParams) {
    const { page, limit, offset } = getPaginationParams(queryParams);
    const { departmentId, courseId, sessionId, teacherId, status, semester, search } = queryParams;

    const [sections, totalCount] = await Promise.all([
      SectionsRepository.listAll({
        limit,
        offset,
        departmentId: departmentId ? Number(departmentId) : undefined,
        courseId: courseId ? Number(courseId) : undefined,
        sessionId: sessionId ? Number(sessionId) : undefined,
        teacherId: teacherId ? Number(teacherId) : undefined,
        status,
        semester: semester ? Number(semester) : undefined,
        search,
      }),
      SectionsRepository.countAll({
        departmentId: departmentId ? Number(departmentId) : undefined,
        courseId: courseId ? Number(courseId) : undefined,
        sessionId: sessionId ? Number(sessionId) : undefined,
        teacherId: teacherId ? Number(teacherId) : undefined,
        status,
        semester: semester ? Number(semester) : undefined,
        search,
      }),
    ]);

    const pagination = buildPaginationMeta(page, limit, totalCount);

    return {
      sections,
      pagination,
    };
  }

  static async getSectionSummaryBySemester(departmentId, sessionId) {
    return SectionsRepository.getSectionSummaryBySemester(
      departmentId ? Number(departmentId) : undefined,
      sessionId ? Number(sessionId) : undefined
    );
  }

  static async getSectionById(id) {
    const section = await SectionsRepository.findById(id);
    if (!section) {
      throw new NotFoundError('Section');
    }
    return section;
  }

  static async createSection(data, actorId = null, req = null) {
    const [course, session] = await Promise.all([
      CoursesRepository.findById(data.courseId),
      AcademicSessionsRepository.findById(data.sessionId),
    ]);

    if (!course) throw new NotFoundError('Course');
    if (!session) throw new NotFoundError('Academic session');

    const existing = await SectionsRepository.findByUniqueComposite(
      data.courseId,
      data.sessionId,
      data.sectionName
    );

    if (existing) {
      throw new ConflictError(
        `Section '${data.sectionName}' already exists for this course and academic session.`
      );
    }

    const section = await SectionsRepository.create(data);

    await AuditService.log({
      actorId,
      action: 'SECTION_CREATE',
      entityName: 'sections',
      entityId: section.id,
      newValues: section,
      req,
    });

    return SectionsRepository.findById(section.id);
  }

  static async updateSection(id, data, actorId = null, req = null) {
    const existing = await SectionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Section');
    }

    if (data.sectionName && data.sectionName.toLowerCase() !== existing.sectionName.toLowerCase()) {
      const conflict = await SectionsRepository.findByUniqueComposite(
        existing.courseId,
        existing.sessionId,
        data.sectionName
      );
      if (conflict && conflict.id !== parseInt(id, 10)) {
        throw new ConflictError(
          `Section '${data.sectionName}' already exists for this course and academic session.`
        );
      }
    }

    const updated = await SectionsRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'SECTION_UPDATE',
      entityName: 'sections',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return SectionsRepository.findById(id);
  }

  static async deleteSection(id, actorId = null, req = null) {
    const existing = await SectionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Section');
    }

    await SectionsRepository.delete(id);

    await AuditService.log({
      actorId,
      action: 'SECTION_DELETE',
      entityName: 'sections',
      entityId: id,
      oldValues: existing,
      req,
    });

    return { message: 'Section deleted successfully.' };
  }
}

module.exports = SectionsService;
