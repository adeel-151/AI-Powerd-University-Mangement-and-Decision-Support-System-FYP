const { query } = require('../../../database/pool');

class AssignmentsRepository {
  static async listAll({ limit, offset, sectionId, teacherId, courseId, status, search, studentId } = {}) {
    const params = [];
    let paramIndex = 1;

    let mySubJoin = 'AND 1=0';
    if (studentId) {
      mySubJoin = `AND my_sub.student_id = $${paramIndex++}`;
      params.push(studentId);
    }

    let sql = `
      SELECT 
        a.id,
        a.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        a.teacher_id AS "teacherId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        a.title,
        a.description,
        a.due_date AS "dueDate",
        a.max_marks AS "maxMarks",
        a.attachment_url AS "attachmentUrl",
        COUNT(sub.id)::int AS "submissionsCount",
        COUNT(sub.id) FILTER (WHERE sub.status = 'graded')::int AS "gradedCount",
        CASE WHEN a.due_date < CURRENT_TIMESTAMP THEN true ELSE false END AS "isPastDue",
        COALESCE(bool_or(my_sub.id IS NOT NULL), false) AS "isSubmitted",
        MAX(my_sub.id) AS "mySubmissionId",
        MAX(my_sub.status) AS "mySubmissionStatus",
        MAX(my_sub.marks_obtained) AS "myMarksObtained",
        MAX(my_sub.feedback) AS "myFeedback",
        MAX(my_sub.submitted_at) AS "mySubmittedAt",
        MAX(my_sub.submission_text) AS "mySubmissionText",
        MAX(my_sub.attachment_url) AS "myAttachmentUrl",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt"
      FROM assignments a
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      JOIN teachers t ON t.id = a.teacher_id
      JOIN users u ON u.id = t.user_id
      LEFT JOIN submissions sub ON sub.assignment_id = a.id
      LEFT JOIN submissions my_sub ON my_sub.assignment_id = a.id ${mySubJoin}
      WHERE 1=1
    `;

    if (sectionId) {
      sql += ` AND a.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (teacherId) {
      sql += ` AND a.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (courseId) {
      sql += ` AND sec.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (studentId) {
      sql += ` AND a.section_id IN (SELECT section_id FROM enrollments WHERE student_id = $${paramIndex++} AND status = 'enrolled')`;
      params.push(studentId);
    }
    if (status === 'active') {
      sql += ` AND a.due_date >= CURRENT_TIMESTAMP`;
    } else if (status === 'past_due') {
      sql += ` AND a.due_date < CURRENT_TIMESTAMP`;
    }
    if (search) {
      sql += ` AND (a.title ILIKE $${paramIndex} OR a.description ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` GROUP BY a.id, sec.id, c.id, ses.id, t.id, u.id ORDER BY a.due_date DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ sectionId, teacherId, courseId, status, search, studentId } = {}) {
    let sql = `
      SELECT COUNT(a.id)::int AS total
      FROM assignments a
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = sec.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND a.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (teacherId) {
      sql += ` AND a.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (courseId) {
      sql += ` AND sec.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (studentId) {
      sql += ` AND a.section_id IN (SELECT section_id FROM enrollments WHERE student_id = $${paramIndex++} AND status = 'enrolled')`;
      params.push(studentId);
    }
    if (status === 'active') {
      sql += ` AND a.due_date >= CURRENT_TIMESTAMP`;
    } else if (status === 'past_due') {
      sql += ` AND a.due_date < CURRENT_TIMESTAMP`;
    }
    if (search) {
      sql += ` AND (a.title ILIKE $${paramIndex} OR a.description ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex})`;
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
        a.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        a.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        u.email AS "teacherEmail",
        a.title,
        a.description,
        a.due_date AS "dueDate",
        a.max_marks AS "maxMarks",
        a.attachment_url AS "attachmentUrl",
        COUNT(sub.id)::int AS "submissionsCount",
        COUNT(sub.id) FILTER (WHERE sub.status = 'graded')::int AS "gradedCount",
        CASE WHEN a.due_date < CURRENT_TIMESTAMP THEN true ELSE false END AS "isPastDue",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt"
      FROM assignments a
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      JOIN teachers t ON t.id = a.teacher_id
      JOIN users u ON u.id = t.user_id
      LEFT JOIN submissions sub ON sub.assignment_id = a.id
      WHERE a.id = $1
      GROUP BY a.id, sec.id, c.id, ses.id, t.id, u.id
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async create({ sectionId, teacherId, title, description, dueDate, maxMarks, attachmentUrl }, client) {
    const sql = `
      INSERT INTO assignments (section_id, teacher_id, title, description, due_date, max_marks, attachment_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, section_id AS "sectionId", teacher_id AS "teacherId", title, description,
                due_date AS "dueDate", max_marks AS "maxMarks", attachment_url AS "attachmentUrl", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      sectionId,
      teacherId,
      title,
      description || null,
      dueDate,
      maxMarks || 100.0,
      attachmentUrl || null,
    ]);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.title !== undefined) {
      setClauses.push(`title = $${index++}`);
      params.push(fields.title);
    }
    if (fields.description !== undefined) {
      setClauses.push(`description = $${index++}`);
      params.push(fields.description);
    }
    if (fields.dueDate !== undefined) {
      setClauses.push(`due_date = $${index++}`);
      params.push(fields.dueDate);
    }
    if (fields.maxMarks !== undefined) {
      setClauses.push(`max_marks = $${index++}`);
      params.push(fields.maxMarks);
    }
    if (fields.attachmentUrl !== undefined) {
      setClauses.push(`attachment_url = $${index++}`);
      params.push(fields.attachmentUrl);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE assignments
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, section_id AS "sectionId", teacher_id AS "teacherId", title, description,
                due_date AS "dueDate", max_marks AS "maxMarks", attachment_url AS "attachmentUrl", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM assignments WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async getSubmissionsByAssignment(assignmentId) {
    const sql = `
      SELECT 
        sub.id,
        sub.assignment_id AS "assignmentId",
        sub.student_id AS "studentId",
        st.roll_number AS "rollNumber",
        st.registration_no AS "registrationNo",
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
      JOIN students st ON st.id = sub.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN teachers gt ON gt.id = sub.graded_by
      LEFT JOIN users gu ON gu.id = gt.user_id
      WHERE sub.assignment_id = $1
      ORDER BY sub.submitted_at DESC
    `;
    const result = await query(sql, [assignmentId]);
    return result.rows;
  }
}

module.exports = AssignmentsRepository;
