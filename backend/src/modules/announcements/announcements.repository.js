const { query } = require('../../database/pool');

class AnnouncementsRepository {
  static async listAll({ limit, offset, targetAudience, authorId, priority, search, activeOnly = true } = {}) {
    let sql = `
      SELECT 
        a.id,
        a.author_id AS "authorId",
        u.first_name || ' ' || u.last_name AS "authorName",
        a.target_audience AS "targetAudience",
        a.target_id AS "targetId",
        a.title,
        a.content,
        a.priority,
        a.is_published AS "isPublished",
        a.published_at AS "publishedAt",
        a.expires_at AS "expiresAt",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt"
      FROM announcements a
      JOIN users u ON u.id = a.author_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (activeOnly) {
      sql += ` AND a.is_published = true AND (a.expires_at IS NULL OR a.expires_at > CURRENT_TIMESTAMP)`;
    }
    if (targetAudience && authorId) {
      sql += ` AND (a.target_audience = 'all' OR a.target_audience = $${paramIndex++} OR a.author_id = $${paramIndex++})`;
      params.push(targetAudience, authorId);
    } else if (targetAudience) {
      sql += ` AND (a.target_audience = 'all' OR a.target_audience = $${paramIndex++})`;
      params.push(targetAudience);
    }
    if (priority) {
      sql += ` AND a.priority = $${paramIndex++}`;
      params.push(priority);
    }
    if (search) {
      sql += ` AND (a.title ILIKE $${paramIndex} OR a.content ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY 
      CASE a.priority
        WHEN 'urgent' THEN 1
        WHEN 'high' THEN 2
        WHEN 'standard' THEN 3
        WHEN 'low' THEN 4
      END,
      a.published_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ targetAudience, authorId, priority, search, activeOnly = true } = {}) {
    let sql = `
      SELECT COUNT(a.id)::int AS total
      FROM announcements a
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (activeOnly) {
      sql += ` AND a.is_published = true AND (a.expires_at IS NULL OR a.expires_at > CURRENT_TIMESTAMP)`;
    }
    if (targetAudience && authorId) {
      sql += ` AND (a.target_audience = 'all' OR a.target_audience = $${paramIndex++} OR a.author_id = $${paramIndex++})`;
      params.push(targetAudience, authorId);
    } else if (targetAudience) {
      sql += ` AND (a.target_audience = 'all' OR a.target_audience = $${paramIndex++})`;
      params.push(targetAudience);
    }
    if (priority) {
      sql += ` AND a.priority = $${paramIndex++}`;
      params.push(priority);
    }
    if (search) {
      sql += ` AND (a.title ILIKE $${paramIndex} OR a.content ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        a.id,
        a.author_id AS "authorId",
        u.first_name || ' ' || u.last_name AS "authorName",
        a.target_audience AS "targetAudience",
        a.target_id AS "targetId",
        a.title,
        a.content,
        a.priority,
        a.is_published AS "isPublished",
        a.published_at AS "publishedAt",
        a.expires_at AS "expiresAt",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt"
      FROM announcements a
      JOIN users u ON u.id = a.author_id
      WHERE a.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async create({ authorId, targetAudience, targetId, title, content, priority, isPublished, expiresAt }, client) {
    const sql = `
      INSERT INTO announcements (author_id, target_audience, target_id, title, content, priority, is_published, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, author_id AS "authorId", target_audience AS "targetAudience", target_id AS "targetId",
                title, content, priority, is_published AS "isPublished", expires_at AS "expiresAt", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      authorId,
      targetAudience || 'all',
      targetId || null,
      title,
      content,
      priority || 'standard',
      isPublished !== undefined ? isPublished : true,
      expiresAt || null,
    ]);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.targetAudience !== undefined) {
      setClauses.push(`target_audience = $${index++}`);
      params.push(fields.targetAudience);
    }
    if (fields.targetId !== undefined) {
      setClauses.push(`target_id = $${index++}`);
      params.push(fields.targetId);
    }
    if (fields.title !== undefined) {
      setClauses.push(`title = $${index++}`);
      params.push(fields.title);
    }
    if (fields.content !== undefined) {
      setClauses.push(`content = $${index++}`);
      params.push(fields.content);
    }
    if (fields.priority !== undefined) {
      setClauses.push(`priority = $${index++}`);
      params.push(fields.priority);
    }
    if (fields.isPublished !== undefined) {
      setClauses.push(`is_published = $${index++}`);
      params.push(fields.isPublished);
    }
    if (fields.expiresAt !== undefined) {
      setClauses.push(`expires_at = $${index++}`);
      params.push(fields.expiresAt);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE announcements
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, target_audience AS "targetAudience", title, content, priority,
                is_published AS "isPublished", expires_at AS "expiresAt", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM announcements WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = AnnouncementsRepository;
