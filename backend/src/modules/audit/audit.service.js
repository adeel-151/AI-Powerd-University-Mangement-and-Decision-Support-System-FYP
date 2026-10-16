const AuditRepository = require('./audit.repository');
const { NotFoundError } = require('../../errors/app-error');

class AuditLogsService {
  static async listAuditLogs(query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      AuditRepository.listAll({
        limit,
        offset,
        actorId: query.actorId,
        action: query.action,
        entityName: query.entityName,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
      }),
      AuditRepository.countAll({
        actorId: query.actorId,
        action: query.action,
        entityName: query.entityName,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
      }),
    ]);

    return {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getAuditLogById(id) {
    const log = await AuditRepository.findById(id);
    if (!log) {
      throw new NotFoundError(`Audit log entry with ID ${id} not found.`);
    }
    return log;
  }
}

module.exports = AuditLogsService;
