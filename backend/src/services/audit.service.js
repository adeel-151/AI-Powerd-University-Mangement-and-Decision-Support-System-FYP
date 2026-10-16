const { query } = require('../database/pool');
const logger = require('../config/logger');

/**
 * Audit Logging Service
 * Records an immutable audit trail entry in PostgreSQL audit_logs table
 */
class AuditService {
  /**
   * Log an administrative or sensitive business event
   * @param {Object} params
   * @param {number|null} params.actorId - User ID who triggered action
   * @param {string} params.action - Action identifier (e.g. 'LOGIN', 'UPDATE_GRADE', 'ROLE_CHANGE')
   * @param {string} params.entityName - Affected entity table name
   * @param {string|number|null} params.entityId - ID of affected record
   * @param {Object|null} params.oldValues - State before modification
   * @param {Object|null} params.newValues - State after modification
   * @param {import('express').Request|null} params.req - Express request object for IP and user agent
   * @param {import('pg').PoolClient|null} params.client - Optional transaction client
   */
  static async log(options = {}) {
    try {
      const actorId = options.actorId !== undefined ? options.actorId : (options.userId !== undefined ? options.userId : null);
      const action = options.action;
      const entityName = options.entityName || options.resource || 'system';
      const entityId = options.entityId !== undefined ? options.entityId : (options.resourceId !== undefined ? options.resourceId : null);
      const oldValues = options.oldValues || null;
      const newValues = options.newValues || options.details || null;
      const req = options.req;
      const client = options.client;

      const ipAddress = options.ipAddress || (req
        ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip || null
        : null);
      const userAgent = options.userAgent || (req ? req.headers['user-agent'] || null : null);

      const sql = `
        INSERT INTO audit_logs (
          actor_id, action, entity_name, entity_id, old_values, new_values, ip_address, user_agent
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `;

      const queryParams = [
        actorId,
        action,
        entityName,
        entityId ? String(entityId) : null,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        ipAddress,
        userAgent,
      ];

      if (client) {
        await client.query(sql, queryParams);
      } else {
        await query(sql, queryParams);
      }
    } catch (err) {
      // Audit failure should not crash the primary operational transaction, but must be logged
      logger.error('Failed to write audit log entry:', err);
    }
  }
}

module.exports = AuditService;
