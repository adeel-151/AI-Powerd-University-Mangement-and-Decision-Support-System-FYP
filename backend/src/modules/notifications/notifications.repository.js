const { query } = require('../../database/pool');

class NotificationsRepository {
  static async listForUser(userId, { limit, offset, isRead, type } = {}) {
    let sql = `
      SELECT 
        id,
        user_id AS "userId",
        title,
        message,
        type,
        reference_entity AS "referenceEntity",
        reference_id AS "referenceId",
        is_read AS "isRead",
        read_at AS "readAt",
        created_at AS "createdAt"
      FROM notifications
      WHERE user_id = $1
    `;
    const params = [userId];
    let paramIndex = 2;

    if (isRead !== undefined) {
      sql += ` AND is_read = $${paramIndex++}`;
      params.push(isRead);
    }
    if (type) {
      sql += ` AND type = $${paramIndex++}`;
      params.push(type);
    }

    sql += ` ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countForUser(userId, { isRead, type } = {}) {
    let sql = `
      SELECT COUNT(id)::int AS total
      FROM notifications
      WHERE user_id = $1
    `;
    const params = [userId];
    let paramIndex = 2;

    if (isRead !== undefined) {
      sql += ` AND is_read = $${paramIndex++}`;
      params.push(isRead);
    }
    if (type) {
      sql += ` AND type = $${paramIndex++}`;
      params.push(type);
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async countUnreadForUser(userId) {
    const sql = `SELECT COUNT(id)::int AS unread FROM notifications WHERE user_id = $1 AND is_read = false`;
    const result = await query(sql, [userId]);
    return result.rows[0].unread;
  }

  static async markAsRead(id, userId) {
    const sql = `
      UPDATE notifications
      SET is_read = true, read_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND user_id = $2
      RETURNING id, is_read AS "isRead", read_at AS "readAt"
    `;
    const result = await query(sql, [id, userId]);
    return result.rows[0] || null;
  }

  static async markAllAsRead(userId) {
    const sql = `
      UPDATE notifications
      SET is_read = true, read_at = CURRENT_TIMESTAMP
      WHERE user_id = $1 AND is_read = false
      RETURNING id
    `;
    const result = await query(sql, [userId]);
    return { updatedCount: result.rows.length };
  }

  static async create({ userId, title, message, type, referenceEntity, referenceId }, client) {
    const sql = `
      INSERT INTO notifications (user_id, title, message, type, reference_entity, reference_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, user_id AS "userId", title, message, type,
                reference_entity AS "referenceEntity", reference_id AS "referenceId",
                is_read AS "isRead", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      userId,
      title,
      message,
      type || 'system',
      referenceEntity || null,
      referenceId || null,
    ]);
    return result.rows[0];
  }
}

module.exports = NotificationsRepository;
