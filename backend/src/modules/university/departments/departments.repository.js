const { query } = require('../../../database/pool');

class DepartmentsRepository {
  static async listAll({ facultyId } = {}) {
    let sql = `
      SELECT 
        d.id,
        d.faculty_id AS "facultyId",
        f.name AS "facultyName",
        f.code AS "facultyCode",
        d.name,
        d.code,
        d.head_of_department_id AS "headOfDepartmentId",
        u.first_name || ' ' || u.last_name AS "headOfDepartmentName",
        d.office_location AS "officeLocation",
        d.contact_email AS "contactEmail",
        COUNT(DISTINCT p.id)::int AS "programCount",
        COUNT(DISTINCT c.id)::int AS "courseCount",
        d.created_at AS "createdAt",
        d.updated_at AS "updatedAt"
      FROM departments d
      JOIN faculties f ON f.id = d.faculty_id
      LEFT JOIN users u ON u.id = d.head_of_department_id
      LEFT JOIN programs p ON p.department_id = d.id
      LEFT JOIN courses c ON c.department_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (facultyId) {
      sql += ` AND d.faculty_id = $1`;
      params.push(facultyId);
    }

    sql += ` GROUP BY d.id, f.id, u.id ORDER BY d.name ASC`;

    const result = await query(sql, params);
    return result.rows;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        d.id,
        d.faculty_id AS "facultyId",
        f.name AS "facultyName",
        f.code AS "facultyCode",
        d.name,
        d.code,
        d.head_of_department_id AS "headOfDepartmentId",
        u.first_name || ' ' || u.last_name AS "headOfDepartmentName",
        d.office_location AS "officeLocation",
        d.contact_email AS "contactEmail",
        d.created_at AS "createdAt",
        d.updated_at AS "updatedAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', p.id,
                'name', p.name,
                'code', p.code,
                'degreeLevel', p.degree_level,
                'totalSemesters', p.total_semesters,
                'totalCreditHours', p.total_credit_hours
              ) ORDER BY p.name ASC
            )
            FROM programs p
            WHERE p.department_id = d.id
          ),
          '[]'
        ) AS programs
      FROM departments d
      JOIN faculties f ON f.id = d.faculty_id
      LEFT JOIN users u ON u.id = d.head_of_department_id
      WHERE d.id = $1
      GROUP BY d.id, f.id, u.id
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByCode(code) {
    const sql = `SELECT id, code FROM departments WHERE UPPER(code) = UPPER($1)`;
    const result = await query(sql, [code]);
    return result.rows[0] || null;
  }

  static async create({ facultyId, name, code, headOfDepartmentId, officeLocation, contactEmail }) {
    const sql = `
      INSERT INTO departments (faculty_id, name, code, head_of_department_id, office_location, contact_email)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, faculty_id AS "facultyId", name, code, head_of_department_id AS "headOfDepartmentId", office_location AS "officeLocation", contact_email AS "contactEmail", created_at AS "createdAt"
    `;
    const result = await query(sql, [
      facultyId,
      name,
      code,
      headOfDepartmentId || null,
      officeLocation || null,
      contactEmail || null,
    ]);
    return result.rows[0];
  }

  static async update(id, fields) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.facultyId !== undefined) {
      setClauses.push(`faculty_id = $${index++}`);
      params.push(fields.facultyId);
    }
    if (fields.name !== undefined) {
      setClauses.push(`name = $${index++}`);
      params.push(fields.name);
    }
    if (fields.code !== undefined) {
      setClauses.push(`code = $${index++}`);
      params.push(fields.code);
    }
    if (fields.headOfDepartmentId !== undefined) {
      setClauses.push(`head_of_department_id = $${index++}`);
      params.push(fields.headOfDepartmentId);
    }
    if (fields.officeLocation !== undefined) {
      setClauses.push(`office_location = $${index++}`);
      params.push(fields.officeLocation);
    }
    if (fields.contactEmail !== undefined) {
      setClauses.push(`contact_email = $${index++}`);
      params.push(fields.contactEmail);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE departments
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, faculty_id AS "facultyId", name, code, head_of_department_id AS "headOfDepartmentId", office_location AS "officeLocation", contact_email AS "contactEmail", updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM departments WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async getDepartmentTelemetry(departmentId) {
    const sql = `
      SELECT
        d.id,
        d.name AS "departmentName",
        d.code AS "departmentCode",
        d.office_location AS "officeLocation",
        d.contact_email AS "contactEmail",
        f.name AS "facultyName",
        (SELECT COUNT(*)::int FROM teachers WHERE department_id = d.id) AS "teachersCount",
        (SELECT COUNT(*)::int FROM students s JOIN programs p ON p.id = s.program_id WHERE p.department_id = d.id) AS "studentsCount",
        (SELECT COUNT(*)::int FROM courses WHERE department_id = d.id) AS "coursesCount",
        (SELECT COUNT(*)::int FROM programs WHERE department_id = d.id) AS "programsCount",
        (SELECT COUNT(DISTINCT s.id)::int FROM sections s JOIN courses c ON c.id = s.course_id WHERE c.department_id = d.id) AS "sectionsCount",
        (
          SELECT ROUND(AVG(s.cgpa)::numeric, 2)::float
          FROM students s
          JOIN programs p ON p.id = s.program_id
          WHERE p.department_id = d.id AND s.cgpa IS NOT NULL AND s.cgpa > 0
        ) AS "averageCgpa"
      FROM departments d
      JOIN faculties f ON f.id = d.faculty_id
      WHERE d.id = $1
    `;
    const result = await query(sql, [departmentId]);
    return result.rows[0] || null;
  }
}

module.exports = DepartmentsRepository;
