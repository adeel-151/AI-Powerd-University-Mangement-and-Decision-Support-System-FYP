const { query } = require('../../database/pool');

class ExamsRepository {
  static async listAll({ limit, offset, sectionId, courseId, sessionId, examType, isPublished, search } = {}) {
    let sql = `
      SELECT 
        ex.id,
        ex.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ex.exam_type AS "examType",
        ex.title,
        ex.exam_date AS "examDate",
        ex.start_time AS "startTime",
        ex.end_time AS "endTime",
        ex.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        ex.total_marks AS "totalMarks",
        ex.weightage_percent AS "weightagePercent",
        ex.is_published AS "isPublished",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = sec.id AND status = 'enrolled') AS "enrolledStudentsCount",
        (SELECT COUNT(*)::int FROM results WHERE exam_id = ex.id) AS "gradedResultsCount",
        ex.created_at AS "createdAt",
        ex.updated_at AS "updatedAt"
      FROM exams ex
      JOIN sections sec ON sec.id = ex.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      LEFT JOIN rooms r ON r.id = ex.room_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND ex.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (courseId) {
      sql += ` AND sec.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (examType) {
      sql += ` AND ex.exam_type = $${paramIndex++}`;
      params.push(examType);
    }
    if (isPublished !== undefined) {
      sql += ` AND ex.is_published = $${paramIndex++}`;
      params.push(isPublished);
    }
    if (search) {
      sql += ` AND (ex.title ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY ex.exam_date DESC, ex.start_time ASC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ sectionId, courseId, sessionId, examType, isPublished, search } = {}) {
    let sql = `
      SELECT COUNT(ex.id)::int AS total
      FROM exams ex
      JOIN sections sec ON sec.id = ex.section_id
      JOIN courses c ON c.id = sec.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND ex.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (courseId) {
      sql += ` AND sec.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (examType) {
      sql += ` AND ex.exam_type = $${paramIndex++}`;
      params.push(examType);
    }
    if (isPublished !== undefined) {
      sql += ` AND ex.is_published = $${paramIndex++}`;
      params.push(isPublished);
    }
    if (search) {
      sql += ` AND (ex.title ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex} OR c.title ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        ex.id,
        ex.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        sec.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        ex.exam_type AS "examType",
        ex.title,
        ex.exam_date AS "examDate",
        ex.start_time AS "startTime",
        ex.end_time AS "endTime",
        ex.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        ex.total_marks AS "totalMarks",
        ex.weightage_percent AS "weightagePercent",
        ex.is_published AS "isPublished",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = sec.id AND status = 'enrolled') AS "enrolledStudentsCount",
        (SELECT COUNT(*)::int FROM results WHERE exam_id = ex.id) AS "gradedResultsCount",
        ex.created_at AS "createdAt",
        ex.updated_at AS "updatedAt"
      FROM exams ex
      JOIN sections sec ON sec.id = ex.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      LEFT JOIN rooms r ON r.id = ex.room_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      WHERE ex.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async create(
    { sectionId, examType, title, examDate, startTime, endTime, roomId, totalMarks, weightagePercent, isPublished },
    client
  ) {
    const sql = `
      INSERT INTO exams (section_id, exam_type, title, exam_date, start_time, end_time, room_id, total_marks, weightage_percent, is_published)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, section_id AS "sectionId", exam_type AS "examType", title, exam_date AS "examDate",
                start_time AS "startTime", end_time AS "endTime", room_id AS "roomId",
                total_marks AS "totalMarks", weightage_percent AS "weightagePercent", is_published AS "isPublished", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      sectionId,
      examType,
      title,
      examDate,
      startTime,
      endTime,
      roomId || null,
      totalMarks || 100.0,
      weightagePercent || 20.0,
      isPublished || false,
    ]);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.examType !== undefined) {
      setClauses.push(`exam_type = $${index++}`);
      params.push(fields.examType);
    }
    if (fields.title !== undefined) {
      setClauses.push(`title = $${index++}`);
      params.push(fields.title);
    }
    if (fields.examDate !== undefined) {
      setClauses.push(`exam_date = $${index++}`);
      params.push(fields.examDate);
    }
    if (fields.startTime !== undefined) {
      setClauses.push(`start_time = $${index++}`);
      params.push(fields.startTime);
    }
    if (fields.endTime !== undefined) {
      setClauses.push(`end_time = $${index++}`);
      params.push(fields.endTime);
    }
    if (fields.roomId !== undefined) {
      setClauses.push(`room_id = $${index++}`);
      params.push(fields.roomId);
    }
    if (fields.totalMarks !== undefined) {
      setClauses.push(`total_marks = $${index++}`);
      params.push(fields.totalMarks);
    }
    if (fields.weightagePercent !== undefined) {
      setClauses.push(`weightage_percent = $${index++}`);
      params.push(fields.weightagePercent);
    }
    if (fields.isPublished !== undefined) {
      setClauses.push(`is_published = $${index++}`);
      params.push(fields.isPublished);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE exams
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, section_id AS "sectionId", exam_type AS "examType", title, exam_date AS "examDate",
                start_time AS "startTime", end_time AS "endTime", room_id AS "roomId",
                total_marks AS "totalMarks", weightage_percent AS "weightagePercent", is_published AS "isPublished", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async setPublished(id, isPublished, client) {
    const sql = `
      UPDATE exams
      SET is_published = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, is_published AS "isPublished", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id, isPublished]);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM exams WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = ExamsRepository;
