const CoursesRepository = require('./courses.repository');
const DepartmentsRepository = require('../departments/departments.repository');
const { NotFoundError, ConflictError, BadRequestError } = require('../../../errors/app-error');
const { getPaginationParams, buildPaginationMeta } = require('../../../utils/pagination');
const { withTransaction } = require('../../../database/transaction');
const AuditService = require('../../../services/audit.service');

class CoursesService {
  static async listCourses(queryParams) {
    const { page, limit, offset } = getPaginationParams(queryParams);
    const { departmentId, semester, courseType, search } = queryParams;

    const [courses, totalCount] = await Promise.all([
      CoursesRepository.listAll({
        limit,
        offset,
        departmentId: departmentId ? Number(departmentId) : undefined,
        semester: semester ? Number(semester) : undefined,
        courseType,
        search,
      }),
      CoursesRepository.countAll({
        departmentId: departmentId ? Number(departmentId) : undefined,
        semester: semester ? Number(semester) : undefined,
        courseType,
        search,
      }),
    ]);

    const pagination = buildPaginationMeta(page, limit, totalCount);

    return {
      courses,
      pagination,
    };
  }

  static async getCurriculumSummary(departmentId) {
    return CoursesRepository.getCurriculumSummary(departmentId);
  }

  static async getCourseById(id) {
    const course = await CoursesRepository.findById(id);
    if (!course) {
      throw new NotFoundError('Course');
    }
    return course;
  }

  static async createCourse(data, actorId = null, req = null) {
    const department = await DepartmentsRepository.findById(data.departmentId);
    if (!department) {
      throw new NotFoundError('Department');
    }

    const existing = await CoursesRepository.findByCode(data.courseCode);
    if (existing) {
      throw new ConflictError(`Course with code '${data.courseCode}' already exists.`);
    }

    const createdCourse = await withTransaction(async (client) => {
      const course = await CoursesRepository.create(data, client);

      if (data.prerequisiteIds && data.prerequisiteIds.length > 0) {
        for (const prereqId of data.prerequisiteIds) {
          if (prereqId === course.id) {
            throw new BadRequestError('Course cannot be a prerequisite of itself.');
          }
          const prereqExists = await CoursesRepository.findById(prereqId);
          if (!prereqExists) {
            throw new NotFoundError(`Prerequisite Course (${prereqId})`);
          }
          await CoursesRepository.addPrerequisite(course.id, prereqId, client);
        }
      }

      await AuditService.log({
        actorId,
        action: 'COURSE_CREATE',
        entityName: 'courses',
        entityId: course.id,
        newValues: course,
        req,
        client,
      });

      return course;
    });

    return CoursesRepository.findById(createdCourse.id);
  }

  static async updateCourse(id, data, actorId = null, req = null) {
    const existing = await CoursesRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Course');
    }

    if (data.departmentId && data.departmentId !== existing.departmentId) {
      const department = await DepartmentsRepository.findById(data.departmentId);
      if (!department) {
        throw new NotFoundError('Department');
      }
    }

    if (data.courseCode && data.courseCode.toUpperCase() !== existing.courseCode.toUpperCase()) {
      const codeTaken = await CoursesRepository.findByCode(data.courseCode);
      if (codeTaken) {
        throw new ConflictError(`Course with code '${data.courseCode}' already exists.`);
      }
    }

    const updated = await CoursesRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'COURSE_UPDATE',
      entityName: 'courses',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return updated;
  }

  static async deleteCourse(id, actorId = null, req = null) {
    const existing = await CoursesRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Course');
    }

    await CoursesRepository.delete(id);

    await AuditService.log({
      actorId,
      action: 'COURSE_DELETE',
      entityName: 'courses',
      entityId: id,
      oldValues: existing,
      req,
    });

    return { message: 'Course deleted successfully.' };
  }

  static async addPrerequisite(courseId, prerequisiteCourseId, actorId = null, req = null) {
    if (parseInt(courseId, 10) === parseInt(prerequisiteCourseId, 10)) {
      throw new BadRequestError('Course cannot be a prerequisite of itself.');
    }

    const [course, prereq] = await Promise.all([
      CoursesRepository.findById(courseId),
      CoursesRepository.findById(prerequisiteCourseId),
    ]);

    if (!course) throw new NotFoundError('Target Course');
    if (!prereq) throw new NotFoundError('Prerequisite Course');

    await CoursesRepository.addPrerequisite(courseId, prerequisiteCourseId);

    await AuditService.log({
      actorId,
      action: 'COURSE_PREREQUISITE_ADD',
      entityName: 'course_prerequisites',
      entityId: `${courseId}_${prerequisiteCourseId}`,
      newValues: { courseId, prerequisiteCourseId },
      req,
    });

    return CoursesRepository.findById(courseId);
  }

  static async removePrerequisite(courseId, prerequisiteCourseId, actorId = null, req = null) {
    const removed = await CoursesRepository.removePrerequisite(courseId, prerequisiteCourseId);
    if (!removed) {
      throw new NotFoundError('Prerequisite mapping');
    }

    await AuditService.log({
      actorId,
      action: 'COURSE_PREREQUISITE_REMOVE',
      entityName: 'course_prerequisites',
      entityId: `${courseId}_${prerequisiteCourseId}`,
      oldValues: { courseId, prerequisiteCourseId },
      req,
    });

    return { message: 'Prerequisite removed successfully.' };
  }
}

module.exports = CoursesService;
