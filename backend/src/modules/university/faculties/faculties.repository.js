const { query } = require('../../../database/pool');

class FacultiesRepository {
  static async listAll() {
    const sql = `
      SELECT 
        f.id,
        f.name,
        f.code,
        f.description,
        f.dean_id AS "deanId",
        u.first_name || ' ' || u.last_name AS "deanName",
        u.email AS "deanEmail",
        COUNT(d.id)::int AS "departmentCount",
        f.created_at AS "createdAt",
        f.updated_at AS "updatedAt"
      FROM faculties f
      LEFT JOIN users u ON u.id = f.dean_id
      LEFT JOIN departments d ON d.faculty_id = f.id
      GROUP BY f.id, u.id
      ORDER BY f.name ASC
    `;
    const result = await query(sql);
    return result.rows;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        f.id,
        f.name,
        f.code,
        f.description,
        f.dean_id AS "deanId",
        u.first_name || ' ' || u.last_name AS "deanName",
        u.email AS "deanEmail",
        f.created_at AS "createdAt",
        f.updated_at AS "updatedAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', d.id,
                'name', d.name,
                'code', d.code,
                'contactEmail', d.contact_email
              ) ORDER BY d.name ASC
            )
            FROM departments d
            WHERE d.faculty_id = f.id
          ),
          '[]'
        ) AS departments
      FROM faculties f
      LEFT JOIN users u ON u.id = f.dean_id
      WHERE f.id = $1
      GROUP BY f.id, u.id
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByCode(code) {
    const sql = `SELECT id, code FROM faculties WHERE UPPER(code) = UPPER($1)`;
    const result = await query(sql, [code]);
    return result.rows[0] || null;
  }

  static async create({ name, code, description, deanId }) {
    const sql = `
      INSERT INTO faculties (name, code, description, dean_id)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, code, description, dean_id AS "deanId", created_at AS "createdAt"
    `;
    const result = await query(sql, [name, code, description || null, deanId || null]);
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
    if (fields.description !== undefined) {
      setClauses.push(`description = $${index++}`);
      params.push(fields.description);
    }
    if (fields.deanId !== undefined) {
      setClauses.push(`dean_id = $${index++}`);
      params.push(fields.deanId);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE faculties
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, name, code, description, dean_id AS "deanId", updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM faculties WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = FacultiesRepository;
