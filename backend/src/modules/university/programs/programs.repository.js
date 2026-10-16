const { query } = require('../../../database/pool');

class ProgramsRepository {
  static async listAll({ departmentId, degreeLevel } = {}) {
    let sql = `
      SELECT 
        p.id,
        p.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        f.name AS "facultyName",
        p.name,
        p.code,
        p.degree_level AS "degreeLevel",
        p.total_semesters AS "totalSemesters",
        p.total_credit_hours AS "totalCreditHours",
        COUNT(s.id)::int AS "studentCount",
        p.created_at AS "createdAt",
        p.updated_at AS "updatedAt"
      FROM programs p
      JOIN departments d ON d.id = p.department_id
      JOIN faculties f ON f.id = d.faculty_id
      LEFT JOIN students s ON s.program_id = p.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND p.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }

    if (degreeLevel) {
      sql += ` AND p.degree_level = $${paramIndex++}`;
      params.push(degreeLevel);
    }

    sql += ` GROUP BY p.id, d.id, f.id ORDER BY p.name ASC`;

    const result = await query(sql, params);
    return result.rows;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        p.id,
        p.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        f.id AS "facultyId",
        f.name AS "facultyName",
        p.name,
        p.code,
        p.degree_level AS "degreeLevel",
        p.total_semesters AS "totalSemesters",
        p.total_credit_hours AS "totalCreditHours",
        p.created_at AS "createdAt",
        p.updated_at AS "updatedAt"
      FROM programs p
      JOIN departments d ON d.id = p.department_id
      JOIN faculties f ON f.id = d.faculty_id
      WHERE p.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByCode(code) {
    const sql = `SELECT id, code FROM programs WHERE UPPER(code) = UPPER($1)`;
    const result = await query(sql, [code]);
    return result.rows[0] || null;
  }

  static async create({ departmentId, name, code, degreeLevel, totalSemesters, totalCreditHours }) {
    const sql = `
      INSERT INTO programs (department_id, name, code, degree_level, total_semesters, total_credit_hours)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, department_id AS "departmentId", name, code, degree_level AS "degreeLevel", total_semesters AS "totalSemesters", total_credit_hours AS "totalCreditHours", created_at AS "createdAt"
    `;
    const result = await query(sql, [
      departmentId,
      name,
      code,
      degreeLevel,
      totalSemesters || 8,
      totalCreditHours,
    ]);
    return result.rows[0];
  }

  static async update(id, fields) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.departmentId !== undefined) {
      setClauses.push(`department_id = $${index++}`);
      params.push(fields.departmentId);
    }
    if (fields.name !== undefined) {
      setClauses.push(`name = $${index++}`);
      params.push(fields.name);
    }
    if (fields.code !== undefined) {
      setClauses.push(`code = $${index++}`);
      params.push(fields.code);
    }
    if (fields.degreeLevel !== undefined) {
      setClauses.push(`degree_level = $${index++}`);
      params.push(fields.degreeLevel);
    }
    if (fields.totalSemesters !== undefined) {
      setClauses.push(`total_semesters = $${index++}`);
      params.push(fields.totalSemesters);
    }
    if (fields.totalCreditHours !== undefined) {
      setClauses.push(`total_credit_hours = $${index++}`);
      params.push(fields.totalCreditHours);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE programs
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, department_id AS "departmentId", name, code, degree_level AS "degreeLevel", total_semesters AS "totalSemesters", total_credit_hours AS "totalCreditHours", updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM programs WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = ProgramsRepository;
