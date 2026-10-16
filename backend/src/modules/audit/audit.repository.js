const { query } = require('../../database/pool');

class AuditRepository {
  static async listAll({ limit, offset, actorId, action, entityName, dateFrom, dateTo } = {}) {
    let sql = `
      SELECT 
        al.id,
        al.actor_id AS "actorId",
        u.first_name || ' ' || u.last_name AS "actorName",
        u.email AS "actorEmail",
        al.action,
        al.entity_name AS "entityName",
        al.entity_id AS "entityId",
        al.old_values AS "oldValues",
        al.new_values AS "newValues",
        al.ip_address AS "ipAddress",
        al.user_agent AS "userAgent",
        al.created_at AS "createdAt"
      FROM audit_logs al
      LEFT JOIN users u ON u.id = al.actor_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (actorId) {
      sql += ` AND al.actor_id = $${paramIndex++}`;
      params.push(actorId);
    }
    if (action) {
      sql += ` AND al.action ILIKE $${paramIndex++}`;
      params.push(`%${action}%`);
    }
    if (entityName) {
      sql += ` AND al.entity_name ILIKE $${paramIndex++}`;
      params.push(`%${entityName}%`);
    }
    if (dateFrom) {
      sql += ` AND al.created_at >= $${paramIndex++}`;
      params.push(dateFrom);
    }
    if (dateTo) {
      sql += ` AND al.created_at <= $${paramIndex++}`;
      params.push(dateTo);
    }

    sql += ` ORDER BY al.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ actorId, action, entityName, dateFrom, dateTo } = {}) {
    let sql = `
      SELECT COUNT(al.id)::int AS total
      FROM audit_logs al
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (actorId) {
      sql += ` AND al.actor_id = $${paramIndex++}`;
      params.push(actorId);
    }
    if (action) {
      sql += ` AND al.action ILIKE $${paramIndex++}`;
      params.push(`%${action}%`);
    }
    if (entityName) {
      sql += ` AND al.entity_name ILIKE $${paramIndex++}`;
      params.push(`%${entityName}%`);
    }
    if (dateFrom) {
      sql += ` AND al.created_at >= $${paramIndex++}`;
      params.push(dateFrom);
    }
    if (dateTo) {
      sql += ` AND al.created_at <= $${paramIndex++}`;
      params.push(dateTo);
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        al.id,
        al.actor_id AS "actorId",
        u.first_name || ' ' || u.last_name AS "actorName",
        u.email AS "actorEmail",
        al.action,
        al.entity_name AS "entityName",
        al.entity_id AS "entityId",
        al.old_values AS "oldValues",
        al.new_values AS "newValues",
        al.ip_address AS "ipAddress",
        al.user_agent AS "userAgent",
        al.created_at AS "createdAt"
      FROM audit_logs al
      LEFT JOIN users u ON u.id = al.actor_id
      WHERE al.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = AuditRepository;
