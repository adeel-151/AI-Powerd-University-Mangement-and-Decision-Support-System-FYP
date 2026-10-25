const { query } = require('../../../database/pool');

class SectionsRepository {
  static async listAll({ limit, offset, departmentId, courseId, sessionId, teacherId, status, semester, search } = {}) {
    let sql = `
      SELECT 
        s.id,
        s.course_id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        s.session_id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        s.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        s.section_name AS "sectionName",
        s.max_capacity AS "maxCapacity",
        s.status,
        COALESCE(
          (SELECT p.name FROM enrollments e JOIN students st ON st.id = e.student_id JOIN programs p ON p.id = st.program_id WHERE e.section_id = s.id LIMIT 1),
          (SELECT p.name FROM programs p WHERE p.department_id = d.id ORDER BY p.id ASC LIMIT 1),
          d.name
        ) AS "programName",
        COALESCE(
          (SELECT p.code FROM enrollments e JOIN students st ON st.id = e.student_id JOIN programs p ON p.id = st.program_id WHERE e.section_id = s.id LIMIT 1),
          (SELECT p.code FROM programs p WHERE p.department_id = d.id ORDER BY p.id ASC LIMIT 1),
          d.code
        ) AS "programCode",
        COALESCE(s.semester, c.semester, 1)::int AS "semester",
        COALESCE(
          (SELECT SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-') FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id LIMIT 1),
          SUBSTRING(ses.code FROM '^[0-9]{4}'),
          SUBSTRING(ses.name FROM '[0-9]{4}'),
          '2026'
        ) AS "batchYear",
        COUNT(e.id)::int AS "enrolledCount",
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt"
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN academic_sessions ses ON ses.id = s.session_id
      LEFT JOIN teachers t ON t.id = s.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      LEFT JOIN enrollments e ON e.section_id = s.id AND e.status = 'enrolled'
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (courseId) {
      sql += ` AND s.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (sessionId) {
      sql += ` AND s.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (teacherId) {
      sql += ` AND s.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (status) {
      sql += ` AND s.status = $${paramIndex++}`;
      params.push(status);
    }
    if (semester) {
      sql += ` AND (s.semester = $${paramIndex} OR c.semester = $${paramIndex})`;
      params.push(Number(semester));
      paramIndex++;
    }
    if (search) {
      sql += ` AND (s.section_name ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` GROUP BY s.id, c.id, d.id, ses.id, t.id, u.id ORDER BY s.semester ASC, c.course_code ASC, s.section_name ASC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ departmentId, courseId, sessionId, teacherId, status, semester, search } = {}) {
    let sql = `
      SELECT COUNT(s.id)::int AS total
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (courseId) {
      sql += ` AND s.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (sessionId) {
      sql += ` AND s.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (teacherId) {
      sql += ` AND s.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (status) {
      sql += ` AND s.status = $${paramIndex++}`;
      params.push(status);
    }
    if (semester) {
      sql += ` AND (s.semester = $${paramIndex} OR c.semester = $${paramIndex})`;
      params.push(Number(semester));
      paramIndex++;
    }
    if (search) {
      sql += ` AND (s.section_name ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        s.id,
        s.course_id AS "courseId",
        c.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        c.lecture_hours AS "lectureHours",
        c.lab_hours AS "labHours",
        s.session_id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        ses.is_active AS "isSessionActive",
        s.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        t.employee_id AS "teacherEmployeeId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        u.email AS "teacherEmail",
        s.section_name AS "sectionName",
        s.max_capacity AS "maxCapacity",
        s.status,
        COALESCE(
          (SELECT p.name FROM enrollments e JOIN students st ON st.id = e.student_id JOIN programs p ON p.id = st.program_id WHERE e.section_id = s.id LIMIT 1),
          (SELECT p.name FROM programs p WHERE p.department_id = d.id ORDER BY p.id ASC LIMIT 1),
          d.name
        ) AS "programName",
        COALESCE(
          (SELECT p.code FROM enrollments e JOIN students st ON st.id = e.student_id JOIN programs p ON p.id = st.program_id WHERE e.section_id = s.id LIMIT 1),
          (SELECT p.code FROM programs p WHERE p.department_id = d.id ORDER BY p.id ASC LIMIT 1),
          d.code
        ) AS "programCode",
        COALESCE(s.semester, c.semester, 1)::int AS "semester",
        COALESCE(
          (SELECT SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-') FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id LIMIT 1),
          SUBSTRING(ses.code FROM '^[0-9]{4}'),
          SUBSTRING(ses.name FROM '[0-9]{4}'),
          '2026'
        ) AS "batchYear",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = s.id AND status = 'enrolled') AS "enrolledCount",
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', ts.id,
                'roomId', ts.room_id,
                'roomNumber', r.room_number,
                'building', r.building,
                'dayOfWeek', ts.day_of_week,
                'startTime', ts.start_time,
                'endTime', ts.end_time
              ) ORDER BY ts.day_of_week, ts.start_time
            )
            FROM timetable_slots ts
            JOIN rooms r ON r.id = ts.room_id
            WHERE ts.section_id = s.id
          ),
          '[]'
        ) AS schedule
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN academic_sessions ses ON ses.id = s.session_id
      LEFT JOIN teachers t ON t.id = s.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      WHERE s.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByUniqueComposite(courseId, sessionId, sectionName) {
    const sql = `
      SELECT id, course_id, session_id, section_name 
      FROM sections 
      WHERE course_id = $1 AND session_id = $2 AND LOWER(section_name) = LOWER($3)
    `;
    const result = await query(sql, [courseId, sessionId, sectionName]);
    return result.rows[0] || null;
  }

  static async create({ courseId, sessionId, teacherId, sectionName, maxCapacity, status, semester }) {
    let targetSemester = semester;
    if (!targetSemester) {
      const cRes = await query('SELECT semester FROM courses WHERE id = $1', [courseId]);
      targetSemester = cRes.rows[0]?.semester || 1;
    }

    const sql = `
      INSERT INTO sections (course_id, session_id, teacher_id, section_name, max_capacity, status, semester)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, course_id AS "courseId", session_id AS "sessionId", teacher_id AS "teacherId", section_name AS "sectionName", max_capacity AS "maxCapacity", status, semester, created_at AS "createdAt"
    `;
    const result = await query(sql, [
      courseId,
      sessionId,
      teacherId || null,
      sectionName,
      maxCapacity || 50,
      status || 'open',
      targetSemester,
    ]);
    return result.rows[0];
  }

  static async update(id, fields) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.teacherId !== undefined) {
      setClauses.push(`teacher_id = $${index++}`);
      params.push(fields.teacherId);
    }
    if (fields.sectionName !== undefined) {
      setClauses.push(`section_name = $${index++}`);
      params.push(fields.sectionName);
    }
    if (fields.maxCapacity !== undefined) {
      setClauses.push(`max_capacity = $${index++}`);
      params.push(fields.maxCapacity);
    }
    if (fields.status !== undefined) {
      setClauses.push(`status = $${index++}`);
      params.push(fields.status);
    }
    if (fields.semester !== undefined) {
      setClauses.push(`semester = $${index++}`);
      params.push(fields.semester);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE sections
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, course_id AS "courseId", session_id AS "sessionId", teacher_id AS "teacherId", section_name AS "sectionName", max_capacity AS "maxCapacity", status, semester, updated_at AS "updatedAt"
    `;
    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  static async getSectionSummaryBySemester(departmentId, sessionId) {
    let sql = `
      SELECT 
        s.semester,
        COUNT(s.id)::int AS "sectionCount",
        COUNT(DISTINCT s.teacher_id)::int AS "assignedTeachersCount",
        COALESCE(SUM(s.max_capacity), 0)::int AS "totalCapacity",
        COUNT(e.id)::int AS "totalEnrolled",
        CASE 
          WHEN SUM(s.max_capacity) > 0 THEN ROUND((COUNT(e.id)::numeric / SUM(s.max_capacity)::numeric) * 100, 1)
          ELSE 0
        END AS "utilizationRate"
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      LEFT JOIN enrollments e ON e.section_id = s.id AND e.status = 'enrolled'
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND s.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }

    sql += ` GROUP BY s.semester ORDER BY s.semester ASC`;
    const result = await query(sql, params);
    return result.rows;
  }

  static async delete(id) {
    const sql = `DELETE FROM sections WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = SectionsRepository;
