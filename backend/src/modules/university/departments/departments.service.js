const DepartmentsRepository = require('./departments.repository');
const FacultiesRepository = require('../faculties/faculties.repository');
const { NotFoundError, ConflictError } = require('../../../errors/app-error');
const AuditService = require('../../../services/audit.service');

class DepartmentsService {
  static async getAllDepartments(filters) {
    return DepartmentsRepository.listAll(filters);
  }

  static async getDepartmentById(id) {
    const department = await DepartmentsRepository.findById(id);
    if (!department) {
      throw new NotFoundError('Department');
    }
    return department;
  }

  static async createDepartment(data, actorId = null, req = null) {
    const faculty = await FacultiesRepository.findById(data.facultyId);
    if (!faculty) {
      throw new NotFoundError('Faculty');
    }

    const existing = await DepartmentsRepository.findByCode(data.code);
    if (existing) {
      throw new ConflictError(`Department with code '${data.code}' already exists.`);
    }

    const department = await DepartmentsRepository.create(data);

    await AuditService.log({
      actorId,
      action: 'DEPARTMENT_CREATE',
      entityName: 'departments',
      entityId: department.id,
      newValues: department,
      req,
    });

    return department;
  }

  static async updateDepartment(id, data, actorId = null, req = null) {
    const existing = await DepartmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Department');
    }

    if (data.facultyId && data.facultyId !== existing.facultyId) {
      const faculty = await FacultiesRepository.findById(data.facultyId);
      if (!faculty) {
        throw new NotFoundError('Faculty');
      }
    }

    if (data.code && data.code.toUpperCase() !== existing.code.toUpperCase()) {
      const codeTaken = await DepartmentsRepository.findByCode(data.code);
      if (codeTaken) {
        throw new ConflictError(`Department with code '${data.code}' already exists.`);
      }
    }

    const updated = await DepartmentsRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'DEPARTMENT_UPDATE',
      entityName: 'departments',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return updated;
  }

  static async deleteDepartment(id, actorId = null, req = null) {
    const existing = await DepartmentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Department');
    }

    await DepartmentsRepository.delete(id);

    await AuditService.log({
      actorId,
      action: 'DEPARTMENT_DELETE',
      entityName: 'departments',
      entityId: id,
      oldValues: existing,
      req,
    });

    return { message: 'Department deleted successfully.' };
  }

  static async getDepartmentTelemetry(id) {
    const telemetry = await DepartmentsRepository.getDepartmentTelemetry(id);
    if (!telemetry) {
      throw new NotFoundError('Department');
    }
    return telemetry;
  }
}

module.exports = DepartmentsService;
