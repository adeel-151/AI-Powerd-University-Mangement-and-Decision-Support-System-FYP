const { query } = require('../../database/pool');

class AcademicSessionsRepository {
  static async listAll({ isActive } = {}) {
    let sql = `
      SELECT 
        s.id,
        s.name,
        s.code,
        s.start_date AS "startDate",
        s.end_date AS "endDate",
        s.is_active AS "isActive",
        COUNT(sec.id)::int AS "sectionCount",
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt"
      FROM academic_sessions s
      LEFT JOIN sections sec ON sec.session_id = s.id
      WHERE 1=1
    `;
    const params = [];

    if (isActive !== undefined) {
      sql += ` AND s.is_active = $1`;
      params.push(isActive);
    }

    sql += ` GROUP BY s.id ORDER BY s.start_date DESC`;

    const result = await query(sql, params);
    return result.rows;
  }

  static async findActive() {
    const sql = `
      SELECT 
        id,
        name,
        code,
        start_date AS "startDate",
        end_date AS "endDate",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
      FROM academic_sessions
      WHERE is_active = TRUE
      LIMIT 1
    `;
    const result = await query(sql);
    return result.rows[0] || null;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        s.id,
        s.name,
        s.code,
        s.start_date AS "startDate",
        s.end_date AS "endDate",
        s.is_active AS "isActive",
        COUNT(sec.id)::int AS "sectionCount",
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt"
      FROM academic_sessions s
      LEFT JOIN sections sec ON sec.session_id = s.id
      WHERE s.id = $1
      GROUP BY s.id
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByCode(code) {
    const sql = `SELECT id, code FROM academic_sessions WHERE UPPER(code) = UPPER($1)`;
    const result = await query(sql, [code]);
    return result.rows[0] || null;
  }

  static async create({ name, code, startDate, endDate, isActive }) {
    const sql = `
      INSERT INTO academic_sessions (name, code, start_date, end_date, is_active)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, name, code, start_date AS "startDate", end_date AS "endDate", is_active AS "isActive", created_at AS "createdAt"
    `;
    const result = await query(sql, [name, code, startDate, endDate, isActive || false]);
    return result.rows[0];
  }

  static async update(id, fields) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.name !== undefined) {
      setClauses.push(`name = $${index++}`);
      params.push(fields.name);
    }
    if (fields.code !== undefined) {
      setClauses.push(`code = $${index++}`);
      params.push(fields.code);
    }
    if (fields.startDate !== undefined) {
      setClauses.push(`start_date = $${index++}`);
      params.push(fields.startDate);
    }
    if (fields.endDate !== undefined) {
      setClauses.push(`end_date = $${index++}`);
      params.push(fields.endDate);
    }
    if (fields.isActive !== undefined) {
      setClauses.push(`is_active = $${index++}`);
      params.push(fields.isActive);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE academic_sessions
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, name, code, start_date AS "startDate", end_date AS "endDate", is_active AS "isActive", updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async setActiveSession(id, client) {
    await client.query(`UPDATE academic_sessions SET is_active = FALSE`);
    const sql = `
      UPDATE academic_sessions
      SET is_active = TRUE
      WHERE id = $1
      RETURNING id, name, code, is_active AS "isActive"
    `;
    const result = await client.query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = AcademicSessionsRepository;
