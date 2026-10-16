const AcademicSessionsRepository = require('./academic-sessions.repository');
const { NotFoundError, ConflictError, BadRequestError } = require('../../errors/app-error');
const { withTransaction } = require('../../database/transaction');
const AuditService = require('../../services/audit.service');

class AcademicSessionsService {
  static async getAllSessions(filters) {
    return AcademicSessionsRepository.listAll(filters);
  }

  static async getActiveSession() {
    const session = await AcademicSessionsRepository.findActive();
    if (!session) {
      throw new NotFoundError('Active academic session');
    }
    return session;
  }

  static async getSessionById(id) {
    const session = await AcademicSessionsRepository.findById(id);
    if (!session) {
      throw new NotFoundError('Academic session');
    }
    return session;
  }

  static async createSession(data, actorId = null, req = null) {
    const existing = await AcademicSessionsRepository.findByCode(data.code);
    if (existing) {
      throw new ConflictError(`Academic session with code '${data.code}' already exists.`);
    }

    if (new Date(data.endDate) <= new Date(data.startDate)) {
      throw new BadRequestError('Session end date must be after start date.');
    }

    const session = await AcademicSessionsRepository.create(data);

    await AuditService.log({
      actorId,
      action: 'ACADEMIC_SESSION_CREATE',
      entityName: 'academic_sessions',
      entityId: session.id,
      newValues: session,
      req,
    });

    return session;
  }

  static async updateSession(id, data, actorId = null, req = null) {
    const existing = await AcademicSessionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Academic session');
    }

    const startDate = data.startDate ? new Date(data.startDate) : new Date(existing.startDate);
    const endDate = data.endDate ? new Date(data.endDate) : new Date(existing.endDate);

    if (endDate <= startDate) {
      throw new BadRequestError('Session end date must be after start date.');
    }

    if (data.code && data.code.toUpperCase() !== existing.code.toUpperCase()) {
      const codeTaken = await AcademicSessionsRepository.findByCode(data.code);
      if (codeTaken) {
        throw new ConflictError(`Academic session with code '${data.code}' already exists.`);
      }
    }

    const updated = await AcademicSessionsRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'ACADEMIC_SESSION_UPDATE',
      entityName: 'academic_sessions',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return updated;
  }

  static async activateSession(id, actorId = null, req = null) {
    const existing = await AcademicSessionsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Academic session');
    }

    const activated = await withTransaction(async (client) => {
      const result = await AcademicSessionsRepository.setActiveSession(id, client);

      await AuditService.log({
        actorId,
        action: 'ACADEMIC_SESSION_ACTIVATE',
        entityName: 'academic_sessions',
        entityId: id,
        newValues: result,
        req,
        client,
      });

      return result;
    });

    return activated;
  }
}

module.exports = AcademicSessionsService;
