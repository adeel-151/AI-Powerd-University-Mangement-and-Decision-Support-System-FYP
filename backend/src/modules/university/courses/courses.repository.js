const { query } = require('../../../database/pool');

class CoursesRepository {
  static async listAll({ limit, offset, departmentId, semester, courseType, search } = {}) {
    let sql = `
      SELECT 
        c.id,
        c.course_code AS "courseCode",
        c.title,
        c.credit_hours AS "creditHours",
        c.lecture_hours AS "lectureHours",
        c.lab_hours AS "labHours",
        c.semester,
        c.course_type AS "courseType",
        c.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        c.description,
        COUNT(DISTINCT s.id)::int AS "sectionCount",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt"
      FROM courses c
      JOIN departments d ON d.id = c.department_id
      LEFT JOIN sections s ON s.course_id = c.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }

    if (semester) {
      sql += ` AND c.semester = $${paramIndex++}`;
      params.push(semester);
    }

    if (courseType) {
      sql += ` AND c.course_type = $${paramIndex++}`;
      params.push(courseType);
    }

    if (search) {
      sql += ` AND (c.course_code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` GROUP BY c.id, d.id ORDER BY c.semester ASC, c.course_code ASC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ departmentId, semester, courseType, search } = {}) {
    let sql = `
      SELECT COUNT(c.id)::int AS total
      FROM courses c
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }

    if (semester) {
      sql += ` AND c.semester = $${paramIndex++}`;
      params.push(semester);
    }

    if (courseType) {
      sql += ` AND c.course_type = $${paramIndex++}`;
      params.push(courseType);
    }

    if (search) {
      sql += ` AND (c.course_code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        c.id,
        c.course_code AS "courseCode",
        c.title,
        c.credit_hours AS "creditHours",
        c.lecture_hours AS "lectureHours",
        c.lab_hours AS "labHours",
        c.semester,
        c.course_type AS "courseType",
        c.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        c.description,
        c.syllabus,
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', p.id,
                'courseCode', p.course_code,
                'title', p.title,
                'creditHours', p.credit_hours
              ) ORDER BY p.course_code
            )
            FROM course_prerequisites cp
            JOIN courses p ON p.id = cp.prerequisite_course_id
            WHERE cp.course_id = c.id
          ),
          '[]'
        ) AS prerequisites
      FROM courses c
      JOIN departments d ON d.id = c.department_id
      WHERE c.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByCode(courseCode) {
    const sql = `SELECT id, course_code AS "courseCode" FROM courses WHERE UPPER(course_code) = UPPER($1)`;
    const result = await query(sql, [courseCode]);
    return result.rows[0] || null;
  }

  static async create({ departmentId, courseCode, title, creditHours, lectureHours, labHours, semester, courseType, description, syllabus }, client = null) {
    const sql = `
      INSERT INTO courses (department_id, course_code, title, credit_hours, lecture_hours, lab_hours, semester, course_type, description, syllabus)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, department_id AS "departmentId", course_code AS "courseCode", title, credit_hours AS "creditHours", lecture_hours AS "lectureHours", lab_hours AS "labHours", semester, course_type AS "courseType", description, syllabus, created_at AS "createdAt"
    `;
    const params = [
      departmentId,
      courseCode,
      title,
      creditHours || 3,
      lectureHours || 3,
      labHours || 0,
      semester || 1,
      courseType || 'Core',
      description || null,
      syllabus || null,
    ];
    const result = client ? await client.query(sql, params) : await query(sql, params);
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
    if (fields.courseCode !== undefined) {
      setClauses.push(`course_code = $${index++}`);
      params.push(fields.courseCode);
    }
    if (fields.title !== undefined) {
      setClauses.push(`title = $${index++}`);
      params.push(fields.title);
    }
    if (fields.creditHours !== undefined) {
      setClauses.push(`credit_hours = $${index++}`);
      params.push(fields.creditHours);
    }
    if (fields.lectureHours !== undefined) {
      setClauses.push(`lecture_hours = $${index++}`);
      params.push(fields.lectureHours);
    }
    if (fields.labHours !== undefined) {
      setClauses.push(`lab_hours = $${index++}`);
      params.push(fields.labHours);
    }
    if (fields.semester !== undefined) {
      setClauses.push(`semester = $${index++}`);
      params.push(fields.semester);
    }
    if (fields.courseType !== undefined) {
      setClauses.push(`course_type = $${index++}`);
      params.push(fields.courseType);
    }
    if (fields.description !== undefined) {
      setClauses.push(`description = $${index++}`);
      params.push(fields.description);
    }
    if (fields.syllabus !== undefined) {
      setClauses.push(`syllabus = $${index++}`);
      params.push(fields.syllabus);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE courses
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, department_id AS "departmentId", course_code AS "courseCode", title, credit_hours AS "creditHours", lecture_hours AS "lectureHours", lab_hours AS "labHours", semester, course_type AS "courseType", updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async getCurriculumSummary(departmentId) {
    const sql = `
      SELECT 
        c.semester,
        COUNT(c.id)::int AS "courseCount",
        COALESCE(SUM(c.credit_hours), 0)::int AS "totalCredits",
        COALESCE(SUM(c.lecture_hours), 0)::int AS "totalLectureHours",
        COALESCE(SUM(c.lab_hours), 0)::int AS "totalLabHours",
        COUNT(DISTINCT s.id)::int AS "sectionCount"
      FROM courses c
      LEFT JOIN sections s ON s.course_id = c.id
      WHERE ($1::bigint IS NULL OR c.department_id = $1)
      GROUP BY c.semester
      ORDER BY c.semester ASC
    `;
    const result = await query(sql, [departmentId ? Number(departmentId) : null]);
    return result.rows;
  }

  static async delete(id) {
    const sql = `DELETE FROM courses WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async addPrerequisite(courseId, prerequisiteCourseId, client = null) {
    const sql = `
      INSERT INTO course_prerequisites (course_id, prerequisite_course_id)
      VALUES ($1, $2)
      ON CONFLICT DO NOTHING
      RETURNING course_id AS "courseId", prerequisite_course_id AS "prerequisiteCourseId"
    `;
    const params = [courseId, prerequisiteCourseId];
    const result = client ? await client.query(sql, params) : await query(sql, params);
    return result.rows[0] || null;
  }

  static async removePrerequisite(courseId, prerequisiteCourseId) {
    const sql = `
      DELETE FROM course_prerequisites 
      WHERE course_id = $1 AND prerequisite_course_id = $2
      RETURNING course_id AS "courseId"
    `;
    const result = await query(sql, [courseId, prerequisiteCourseId]);
    return result.rows[0] || null;
  }
}

module.exports = CoursesRepository;
