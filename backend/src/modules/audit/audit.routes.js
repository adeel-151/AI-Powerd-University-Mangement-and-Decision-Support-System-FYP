const express = require('express');
const AuditLogsController = require('./audit.controller');
const { queryAuditLogSchema } = require('./audit.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const authorizePermission = require('../../middleware/authorize-permission');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Restricted to Super Administrators with audit:read permission
router.use(authorizeRole(ROLES.SUPER_ADMIN), authorizePermission('audit:read'));

// List security audit logs
router.get(
  '/',
  validateRequest(queryAuditLogSchema, 'query'),
  AuditLogsController.listAuditLogs
);

// View single audit trail event
router.get('/:id', AuditLogsController.getAuditLogById);

module.exports = router;
