const express = require('express');
const path = require('path');
const fs = require('fs');
const { StatusCodes } = require('http-status-codes');
const BackupService = require('./backup.service');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const AuditService = require('../../services/audit.service');
const { jobQueueService } = require('../../services/job-queue.service');
const asyncHandler = require('../../utils/async-handler');
const ApiResponse = require('../../utils/api-response');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN));

// POST /api/v1/system/backup - Trigger manual DB snapshot (supports ?async=true)
router.post(
  '/',
  asyncHandler(async (req, res) => {
    if (req.query?.async === 'true' || req.body?.async === true) {
      const job = await jobQueueService.enqueue(
        'database_backup',
        { requestedBy: req.user.email },
        req.user.id
      );

      await AuditService.log({
        action: 'SYSTEM_BACKUP_QUEUED',
        entityName: 'database_backups',
        entityId: job.id,
        actorId: req.user.id,
        actorEmail: req.user.email,
        actorRole: req.user.roles?.[0] || 'super_admin',
        req,
        newValues: { jobId: job.id, type: job.type },
      });

      return ApiResponse.success(res, { job, async: true }, 'Database backup queued as background job', StatusCodes.ACCEPTED);
    }

    const backupResult = await BackupService.createBackup();

    // Audit log this administrative snapshot
    await AuditService.log({
      action: 'SYSTEM_BACKUP_GENERATED',
      entityName: 'database_backups',
      actorId: req.user.id,
      actorEmail: req.user.email,
      actorRole: req.user.roles?.[0] || 'super_admin',
      ipAddress: req.ip || req.connection?.remoteAddress,
      userAgent: req.headers['user-agent'],
      newValues: backupResult,
    });

    return ApiResponse.success(res, backupResult, 'Database snapshot generated and persisted successfully');
  })
);

// GET /api/v1/system/backup - List past snapshots
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const list = BackupService.listBackups();
    return ApiResponse.success(res, list, 'Available database backups retrieved');
  })
);

// GET /api/v1/system/backup/download/:filename - Download snapshot
router.get(
  '/download/:filename',
  asyncHandler(async (req, res) => {
    const { filename } = req.params;
    // Security sanitization against path traversal
    const safeFilename = path.basename(filename);
    const backupDir = BackupService.getBackupDir();
    const filePath = path.join(backupDir, safeFilename);

    if (!fs.existsSync(filePath)) {
      return ApiResponse.error(
        res,
        'BACKUP_NOT_FOUND',
        'Backup file not found.',
        StatusCodes.NOT_FOUND
      );
    }

    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('Content-Type', safeFilename.endsWith('.gz') ? 'application/gzip' : 'application/json');
    return res.sendFile(filePath);
  })
);

// POST /api/v1/system/backup/restore - Transactional restore from snapshot (Super Admin only)
router.post(
  '/restore',
  authorizeRole(ROLES.SUPER_ADMIN),
  asyncHandler(async (req, res) => {
    const { filename, replace = false } = req.body || {};
    const restoreSummary = await BackupService.restoreBackup(filename, { replace: Boolean(replace) });

    await AuditService.log({
      action: 'SYSTEM_BACKUP_RESTORED',
      entityName: 'database_backups',
      entityId: restoreSummary.filename,
      actorId: req.user.id,
      req,
      newValues: restoreSummary,
    });

    return ApiResponse.success(
      res,
      restoreSummary,
      `Database restore completed (${restoreSummary.restoredRows} row(s) applied)`
    );
  })
);

module.exports = router;
