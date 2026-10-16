const ProgramsRepository = require('./programs.repository');
const DepartmentsRepository = require('../departments/departments.repository');
const { NotFoundError, ConflictError } = require('../../../errors/app-error');
const AuditService = require('../../../services/audit.service');

class ProgramsService {
  static async getAllPrograms(filters) {
    return ProgramsRepository.listAll(filters);
  }

  static async getProgramById(id) {
    const program = await ProgramsRepository.findById(id);
    if (!program) {
      throw new NotFoundError('Program');
    }
    return program;
  }

  static async createProgram(data, actorId = null, req = null) {
    const department = await DepartmentsRepository.findById(data.departmentId);
    if (!department) {
      throw new NotFoundError('Department');
    }

    const existing = await ProgramsRepository.findByCode(data.code);
    if (existing) {
      throw new ConflictError(`Program with code '${data.code}' already exists.`);
    }

    const program = await ProgramsRepository.create(data);

    await AuditService.log({
      actorId,
      action: 'PROGRAM_CREATE',
      entityName: 'programs',
      entityId: program.id,
      newValues: program,
      req,
    });

    return program;
  }

  static async updateProgram(id, data, actorId = null, req = null) {
    const existing = await ProgramsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Program');
    }

    if (data.departmentId && data.departmentId !== existing.departmentId) {
      const department = await DepartmentsRepository.findById(data.departmentId);
      if (!department) {
        throw new NotFoundError('Department');
      }
    }

    if (data.code && data.code.toUpperCase() !== existing.code.toUpperCase()) {
      const codeTaken = await ProgramsRepository.findByCode(data.code);
      if (codeTaken) {
        throw new ConflictError(`Program with code '${data.code}' already exists.`);
      }
    }

    const updated = await ProgramsRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'PROGRAM_UPDATE',
      entityName: 'programs',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return updated;
  }

  static async deleteProgram(id, actorId = null, req = null) {
    const existing = await ProgramsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Program');
    }

    await ProgramsRepository.delete(id);

    await AuditService.log({
      actorId,
      action: 'PROGRAM_DELETE',
      entityName: 'programs',
      entityId: id,
      oldValues: existing,
      req,
    });

    return { message: 'Program deleted successfully.' };
  }
}

module.exports = ProgramsService;
