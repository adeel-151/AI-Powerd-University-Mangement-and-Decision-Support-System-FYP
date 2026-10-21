const { query } = require('../../database/pool');

class EnrollmentsRepository {
  static async listAll({ limit, offset, studentId, sectionId, courseId, sessionId, status, departmentId } = {}) {
    let sql = `
      SELECT 
        e.id,
        e.student_id AS "studentId",
        st.roll_number AS "studentRollNumber",
        st.registration_no AS "studentRegistrationNo",
        st.current_semester AS "currentSemester",
        st.current_semester AS "semester",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        e.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        p.id AS "programId",
        p.name AS "programName",
        p.code AS "programCode",
        COALESCE(SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-'), SUBSTRING(ses.code FROM '^[0-9]{4}'), '2026') AS "batchYear",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        tu.first_name || ' ' || tu.last_name AS "teacherName",
        e.enrollment_date AS "enrollmentDate",
        e.status,
        e.final_numeric_score AS "finalNumericScore",
        e.grade,
        e.grade_points AS "gradePoints",
        e.created_at AS "createdAt",
        e.updated_at AS "updatedAt"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN programs p ON p.id = st.program_id
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      LEFT JOIN users tu ON tu.id = t.user_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (studentId) {
      sql += ` AND e.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (sectionId) {
      sql += ` AND e.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (courseId) {
      sql += ` AND sec.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (status) {
      sql += ` AND e.status = $${paramIndex++}`;
      params.push(status);
    }

    sql += ` ORDER BY e.enrollment_date DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ studentId, sectionId, courseId, sessionId, status, departmentId } = {}) {
    let sql = `
      SELECT COUNT(e.id)::int AS total
      FROM enrollments e
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = sec.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (studentId) {
      sql += ` AND e.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (sectionId) {
      sql += ` AND e.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (courseId) {
      sql += ` AND sec.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (status) {
      sql += ` AND e.status = $${paramIndex++}`;
      params.push(status);
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        e.id,
        e.student_id AS "studentId",
        st.user_id AS "studentUserId",
        st.roll_number AS "studentRollNumber",
        st.registration_no AS "studentRegistrationNo",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        e.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        sec.max_capacity AS "sectionMaxCapacity",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        ses.is_active AS "isSessionActive",
        sec.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        tu.first_name || ' ' || tu.last_name AS "teacherName",
        e.enrollment_date AS "enrollmentDate",
        e.status,
        e.final_numeric_score AS "finalNumericScore",
        e.grade,
        e.grade_points AS "gradePoints",
        e.created_at AS "createdAt",
        e.updated_at AS "updatedAt"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      LEFT JOIN users tu ON tu.id = t.user_id
      WHERE e.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByStudentAndSection(studentId, sectionId) {
    const sql = `
      SELECT id, student_id, section_id, status 
      FROM enrollments 
      WHERE student_id = $1 AND section_id = $2
    `;
    const result = await query(sql, [studentId, sectionId]);
    return result.rows[0] || null;
  }

  static async countActiveBySection(sectionId) {
    const sql = `SELECT COUNT(*)::int AS count FROM enrollments WHERE section_id = $1 AND status = 'enrolled'`;
    const result = await query(sql, [sectionId]);
    return result.rows[0].count;
  }

  static async checkUnmetPrerequisites(studentId, courseId) {
    // Find prerequisites of courseId that student has NOT passed with a non-failing grade
    const sql = `
      SELECT 
        prereq.id,
        prereq.course_code AS "courseCode",
        prereq.title
      FROM course_prerequisites cp
      JOIN courses prereq ON prereq.id = cp.prerequisite_course_id
      WHERE cp.course_id = $1
        AND NOT EXISTS (
          SELECT 1 
          FROM enrollments e
          JOIN sections s ON s.id = e.section_id
          WHERE e.student_id = $2
            AND s.course_id = prereq.id
            AND e.status = 'completed'
            AND e.grade NOT IN ('F', 'W', 'I')
        )
    `;
    const result = await query(sql, [courseId, studentId]);
    return result.rows;
  }

  static async create({ studentId, sectionId, status }, client) {
    const sql = `
      INSERT INTO enrollments (student_id, section_id, status)
      VALUES ($1, $2, $3)
      RETURNING id, student_id AS "studentId", section_id AS "sectionId", status, enrollment_date AS "enrollmentDate", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [studentId, sectionId, status || 'enrolled']);
    return result.rows[0];
  }

  static async updateStatus(id, status, client) {
    const sql = `
      UPDATE enrollments
      SET status = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, student_id AS "studentId", section_id AS "sectionId", status, updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id, status]);
    return result.rows[0] || null;
  }

  static async recordGrade(id, { finalNumericScore, grade, gradePoints, status }, client) {
    const sql = `
      UPDATE enrollments
      SET final_numeric_score = $2,
          grade = $3,
          grade_points = $4,
          status = $5,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, student_id AS "studentId", section_id AS "sectionId", final_numeric_score AS "finalNumericScore",
                grade, grade_points AS "gradePoints", status, updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id, finalNumericScore, grade, gradePoints, status || 'completed']);
    return result.rows[0] || null;
  }

  static async recalculateStudentCGPA(studentId, client) {
    // Standard CGPA = sum(credit_hours * grade_points) / sum(credit_hours) for completed graded courses
    const calcSql = `
      SELECT 
        COALESCE(SUM(c.credit_hours * e.grade_points), 0)::numeric / NULLIF(COALESCE(SUM(c.credit_hours), 0), 0) AS new_cgpa
      FROM enrollments e
      JOIN sections s ON s.id = e.section_id
      JOIN courses c ON c.id = s.course_id
      WHERE e.student_id = $1 
        AND e.status = 'completed' 
        AND e.grade_points IS NOT NULL
        AND e.grade NOT IN ('W', 'I');
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const calcRes = await executeQuery(calcSql, [studentId]);
    const newCgpa = calcRes.rows[0].new_cgpa ? parseFloat(calcRes.rows[0].new_cgpa).toFixed(2) : 0.00;

    await executeQuery(
      `UPDATE students SET cgpa = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [studentId, newCgpa]
    );

    return newCgpa;
  }
}

module.exports = EnrollmentsRepository;
