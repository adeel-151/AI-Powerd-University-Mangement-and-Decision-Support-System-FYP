const FacultiesRepository = require('./faculties.repository');
const { NotFoundError, ConflictError } = require('../../../errors/app-error');
const AuditService = require('../../../services/audit.service');

class FacultiesService {
  static async getAllFaculties() {
    return FacultiesRepository.listAll();
  }

  static async getFacultyById(id) {
    const faculty = await FacultiesRepository.findById(id);
    if (!faculty) {
      throw new NotFoundError('Faculty');
    }
    return faculty;
  }

  static async createFaculty(data, actorId = null, req = null) {
    const existing = await FacultiesRepository.findByCode(data.code);
    if (existing) {
      throw new ConflictError(`Faculty with code '${data.code}' already exists.`);
    }

    const faculty = await FacultiesRepository.create(data);

    await AuditService.log({
      actorId,
      action: 'FACULTY_CREATE',
      entityName: 'faculties',
      entityId: faculty.id,
      newValues: faculty,
      req,
    });

    return faculty;
  }

  static async updateFaculty(id, data, actorId = null, req = null) {
    const existing = await FacultiesRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Faculty');
    }

    if (data.code && data.code.toUpperCase() !== existing.code.toUpperCase()) {
      const codeTaken = await FacultiesRepository.findByCode(data.code);
      if (codeTaken) {
        throw new ConflictError(`Faculty with code '${data.code}' already exists.`);
      }
    }

    const updated = await FacultiesRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'FACULTY_UPDATE',
      entityName: 'faculties',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return updated;
  }

  static async deleteFaculty(id, actorId = null, req = null) {
    const existing = await FacultiesRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Faculty');
    }

    await FacultiesRepository.delete(id);

    await AuditService.log({
      actorId,
      action: 'FACULTY_DELETE',
      entityName: 'faculties',
      entityId: id,
      oldValues: existing,
      req,
    });

    return { message: 'Faculty deleted successfully.' };
  }
}

module.exports = FacultiesService;
