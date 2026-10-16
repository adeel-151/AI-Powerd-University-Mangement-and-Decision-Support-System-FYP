const express = require('express');
const AuditLogsController = require('./audit.controller');
const { queryAuditLogSchema } = require('./audit.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Restricted to Super Administrators for institutional governance
router.use(authorizeRole(ROLES.SUPER_ADMIN));

// List security audit logs
router.get(
  '/',
  validateRequest(queryAuditLogSchema, 'query'),
  AuditLogsController.listAuditLogs
);

// View single audit trail event
router.get('/:id', AuditLogsController.getAuditLogById);

module.exports = router;
