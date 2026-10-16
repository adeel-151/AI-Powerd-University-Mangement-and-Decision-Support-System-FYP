const { query } = require('../../../database/pool');

class SubmissionsRepository {
  static async listAll({ limit, offset, assignmentId, studentId, status } = {}) {
    let sql = `
      SELECT 
        sub.id,
        sub.assignment_id AS "assignmentId",
        a.title AS "assignmentTitle",
        a.max_marks AS "assignmentMaxMarks",
        a.due_date AS "assignmentDueDate",
        sec.id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        sub.student_id AS "studentId",
        st.roll_number AS "studentRollNumber",
        st.registration_no AS "studentRegistrationNo",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        sub.submitted_at AS "submittedAt",
        sub.submission_text AS "submissionText",
        sub.attachment_url AS "attachmentUrl",
        sub.marks_obtained AS "marksObtained",
        sub.feedback,
        sub.graded_by AS "gradedBy",
        gu.first_name || ' ' || gu.last_name AS "gradedByName",
        sub.graded_at AS "gradedAt",
        sub.status,
        sub.created_at AS "createdAt",
        sub.updated_at AS "updatedAt"
      FROM submissions sub
      JOIN assignments a ON a.id = sub.assignment_id
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN students st ON st.id = sub.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN teachers gt ON gt.id = sub.graded_by
      LEFT JOIN users gu ON gu.id = gt.user_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (assignmentId) {
      sql += ` AND sub.assignment_id = $${paramIndex++}`;
      params.push(assignmentId);
    }
    if (studentId) {
      sql += ` AND sub.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (status) {
      sql += ` AND sub.status = $${paramIndex++}`;
      params.push(status);
    }

    sql += ` ORDER BY sub.submitted_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ assignmentId, studentId, status } = {}) {
    let sql = `
      SELECT COUNT(sub.id)::int AS total
      FROM submissions sub
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (assignmentId) {
      sql += ` AND sub.assignment_id = $${paramIndex++}`;
      params.push(assignmentId);
    }
    if (studentId) {
      sql += ` AND sub.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (status) {
      sql += ` AND sub.status = $${paramIndex++}`;
      params.push(status);
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        sub.id,
        sub.assignment_id AS "assignmentId",
        a.title AS "assignmentTitle",
        a.max_marks AS "assignmentMaxMarks",
        a.due_date AS "assignmentDueDate",
        a.section_id AS "sectionId",
        a.teacher_id AS "assignmentTeacherId",
        at.user_id AS "teacherUserId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        sub.student_id AS "studentId",
        st.user_id AS "studentUserId",
        st.roll_number AS "studentRollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        sub.submitted_at AS "submittedAt",
        sub.submission_text AS "submissionText",
        sub.attachment_url AS "attachmentUrl",
        sub.marks_obtained AS "marksObtained",
        sub.feedback,
        sub.graded_by AS "gradedBy",
        gu.first_name || ' ' || gu.last_name AS "gradedByName",
        sub.graded_at AS "gradedAt",
        sub.status,
        sub.created_at AS "createdAt",
        sub.updated_at AS "updatedAt"
      FROM submissions sub
      JOIN assignments a ON a.id = sub.assignment_id
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN teachers at ON at.id = a.teacher_id
      JOIN students st ON st.id = sub.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN teachers gt ON gt.id = sub.graded_by
      LEFT JOIN users gu ON gu.id = gt.user_id
      WHERE sub.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByAssignmentAndStudent(assignmentId, studentId) {
    const sql = `
      SELECT id, assignment_id, student_id, status, marks_obtained, submitted_at
      FROM submissions
      WHERE assignment_id = $1 AND student_id = $2
    `;
    const result = await query(sql, [assignmentId, studentId]);
    return result.rows[0] || null;
  }

  static async createOrUpdate({ assignmentId, studentId, submissionText, attachmentUrl, status }, client) {
    const sql = `
      INSERT INTO submissions (assignment_id, student_id, submission_text, attachment_url, status, submitted_at)
      VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
      ON CONFLICT (assignment_id, student_id)
      DO UPDATE SET 
        submission_text = EXCLUDED.submission_text,
        attachment_url = EXCLUDED.attachment_url,
        status = EXCLUDED.status,
        submitted_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, assignment_id AS "assignmentId", student_id AS "studentId",
                submission_text AS "submissionText", attachment_url AS "attachmentUrl",
                status, submitted_at AS "submittedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      assignmentId,
      studentId,
      submissionText || null,
      attachmentUrl || null,
      status || 'submitted',
    ]);
    return result.rows[0];
  }

  static async gradeSubmission(id, { marksObtained, feedback, gradedBy }, client) {
    const sql = `
      UPDATE submissions
      SET marks_obtained = $2,
          feedback = $3,
          graded_by = $4,
          graded_at = CURRENT_TIMESTAMP,
          status = 'graded',
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, assignment_id AS "assignmentId", student_id AS "studentId",
                marks_obtained AS "marksObtained", feedback, graded_by AS "gradedBy",
                graded_at AS "gradedAt", status, updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id, marksObtained, feedback || null, gradedBy]);
    return result.rows[0] || null;
  }
}

module.exports = SubmissionsRepository;
