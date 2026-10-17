const express = require('express');
const path = require('path');
const fs = require('fs');
const { StatusCodes } = require('http-status-codes');
const BackupService = require('./backup.service');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');
const AuditService = require('../../services/audit.service');
const asyncHandler = require('../../utils/async-handler');
const ApiResponse = require('../../utils/api-response');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN));

// POST /api/v1/system/backup - Trigger manual DB snapshot
router.post(
  '/',
  asyncHandler(async (req, res) => {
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
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Backup file not found.',
      });
    }

    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('Content-Type', 'application/json');
    return res.sendFile(filePath);
  })
);

module.exports = router;
