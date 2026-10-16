const AuditLogsService = require('./audit.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class AuditLogsController {
  static listAuditLogs = asyncHandler(async (req, res) => {
    const result = await AuditLogsService.listAuditLogs(req.query);
    return ApiResponse.paginated(res, result.logs, result.pagination, 'Security audit trail retrieved');
  });

  static getAuditLogById = asyncHandler(async (req, res) => {
    const log = await AuditLogsService.getAuditLogById(req.params.id);
    return ApiResponse.success(res, log, 'Audit log event details retrieved');
  });
}

module.exports = AuditLogsController;
