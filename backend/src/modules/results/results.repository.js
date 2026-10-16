const { query } = require('../../database/pool');

class ResultsRepository {
  static async listAll({ limit, offset, examId, studentId, sectionId } = {}) {
    let sql = `
      SELECT 
        r.id,
        r.exam_id AS "examId",
        ex.title AS "examTitle",
        ex.exam_type AS "examType",
        ex.total_marks AS "totalMarks",
        ex.weightage_percent AS "weightagePercent",
        sec.id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        r.student_id AS "studentId",
        st.roll_number AS "studentRollNumber",
        st.registration_no AS "studentRegistrationNo",
        u.first_name || ' ' || u.last_name AS "studentName",
        r.marks_obtained AS "marksObtained",
        ROUND((r.marks_obtained / NULLIF(ex.total_marks, 0) * 100), 2) AS "percentage",
        r.grade_letter AS "gradeLetter",
        r.remarks,
        r.published_at AS "publishedAt",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"
      FROM results r
      JOIN exams ex ON ex.id = r.exam_id
      JOIN sections sec ON sec.id = ex.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN students st ON st.id = r.student_id
      JOIN users u ON u.id = st.user_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (examId) {
      sql += ` AND r.exam_id = $${paramIndex++}`;
      params.push(examId);
    }
    if (studentId) {
      sql += ` AND r.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (sectionId) {
      sql += ` AND sec.id = $${paramIndex++}`;
      params.push(sectionId);
    }

    sql += ` ORDER BY r.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ examId, studentId, sectionId } = {}) {
    let sql = `
      SELECT COUNT(r.id)::int AS total
      FROM results r
      JOIN exams ex ON ex.id = r.exam_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (examId) {
      sql += ` AND r.exam_id = $${paramIndex++}`;
      params.push(examId);
    }
    if (studentId) {
      sql += ` AND r.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (sectionId) {
      sql += ` AND ex.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        r.id,
        r.exam_id AS "examId",
        ex.title AS "examTitle",
        ex.exam_type AS "examType",
        ex.total_marks AS "totalMarks",
        ex.weightage_percent AS "weightagePercent",
        ex.section_id AS "sectionId",
        sec.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        r.student_id AS "studentId",
        st.user_id AS "studentUserId",
        st.roll_number AS "studentRollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        r.marks_obtained AS "marksObtained",
        ROUND((r.marks_obtained / NULLIF(ex.total_marks, 0) * 100), 2) AS "percentage",
        r.grade_letter AS "gradeLetter",
        r.remarks,
        r.published_at AS "publishedAt",
        r.created_at AS "createdAt",
        r.updated_at AS "updatedAt"
      FROM results r
      JOIN exams ex ON ex.id = r.exam_id
      JOIN sections sec ON sec.id = ex.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN students st ON st.id = r.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      WHERE r.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByExamAndStudent(examId, studentId) {
    const sql = `
      SELECT id, exam_id, student_id, marks_obtained, grade_letter 
      FROM results 
      WHERE exam_id = $1 AND student_id = $2
    `;
    const result = await query(sql, [examId, studentId]);
    return result.rows[0] || null;
  }

  static async upsertResult({ examId, studentId, marksObtained, gradeLetter, remarks }, client) {
    const sql = `
      INSERT INTO results (exam_id, student_id, marks_obtained, grade_letter, remarks, published_at)
      VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
      ON CONFLICT (exam_id, student_id)
      DO UPDATE SET 
        marks_obtained = EXCLUDED.marks_obtained,
        grade_letter = EXCLUDED.grade_letter,
        remarks = EXCLUDED.remarks,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, exam_id AS "examId", student_id AS "studentId", marks_obtained AS "marksObtained",
                grade_letter AS "gradeLetter", remarks, published_at AS "publishedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [examId, studentId, marksObtained, gradeLetter || null, remarks || null]);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.marksObtained !== undefined) {
      setClauses.push(`marks_obtained = $${index++}`);
      params.push(fields.marksObtained);
    }
    if (fields.gradeLetter !== undefined) {
      setClauses.push(`grade_letter = $${index++}`);
      params.push(fields.gradeLetter);
    }
    if (fields.remarks !== undefined) {
      setClauses.push(`remarks = $${index++}`);
      params.push(fields.remarks);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE results
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, exam_id AS "examId", student_id AS "studentId", marks_obtained AS "marksObtained",
                grade_letter AS "gradeLetter", remarks, updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async getExamSummary(examId) {
    const sql = `
      SELECT 
        ex.id AS "examId",
        ex.title AS "examTitle",
        ex.total_marks AS "totalMarks",
        COUNT(r.id)::int AS "gradedCount",
        ROUND(COALESCE(AVG(r.marks_obtained), 0), 2) AS "averageMarks",
        COALESCE(MAX(r.marks_obtained), 0) AS "highestMarks",
        COALESCE(MIN(r.marks_obtained), 0) AS "lowestMarks",
        COUNT(r.id) FILTER (WHERE (r.marks_obtained / NULLIF(ex.total_marks, 0) * 100) >= 50.0)::int AS "passedCount",
        COUNT(r.id) FILTER (WHERE (r.marks_obtained / NULLIF(ex.total_marks, 0) * 100) < 50.0)::int AS "failedCount",
        ROUND(
          COALESCE(
            (COUNT(r.id) FILTER (WHERE (r.marks_obtained / NULLIF(ex.total_marks, 0) * 100) >= 50.0)::numeric / 
             NULLIF(COUNT(r.id), 0)) * 100, 
            0
          ), 
          2
        ) AS "passPercentage",
        COALESCE(
          json_object_agg(
            COALESCE(r.grade_letter, 'Ungraded'),
            grade_counts.count
          ),
          '{}'
        ) AS "gradeDistribution"
      FROM exams ex
      LEFT JOIN results r ON r.exam_id = ex.id
      LEFT JOIN (
        SELECT exam_id, grade_letter, COUNT(*)::int as count
        FROM results
        GROUP BY exam_id, grade_letter
      ) grade_counts ON grade_counts.exam_id = ex.id AND grade_counts.grade_letter IS NOT DISTINCT FROM r.grade_letter
      WHERE ex.id = $1
      GROUP BY ex.id
    `;
    const result = await query(sql, [examId]);
    return result.rows[0] || null;
  }

  static async getStudentResults(studentId) {
    const sql = `
      SELECT 
        r.id,
        ex.id AS "examId",
        ex.title AS "examTitle",
        ex.exam_type AS "examType",
        ex.total_marks AS "totalMarks",
        ex.weightage_percent AS "weightagePercent",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        sec.section_name AS "sectionName",
        r.marks_obtained AS "marksObtained",
        ROUND((r.marks_obtained / NULLIF(ex.total_marks, 0) * 100), 2) AS "percentage",
        r.grade_letter AS "gradeLetter",
        r.remarks,
        r.published_at AS "publishedAt"
      FROM results r
      JOIN exams ex ON ex.id = r.exam_id
      JOIN sections sec ON sec.id = ex.section_id
      JOIN courses c ON c.id = sec.course_id
      WHERE r.student_id = $1 AND ex.is_published = true
      ORDER BY ex.exam_date DESC
    `;
    const result = await query(sql, [studentId]);
    return result.rows;
  }
}

module.exports = ResultsRepository;
