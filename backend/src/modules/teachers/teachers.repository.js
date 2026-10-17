const { query } = require('../../database/pool');

class TeachersRepository {
  static async listAll({ limit, offset, departmentId, designation, status, search } = {}) {
    let sql = `
      SELECT 
        t.id,
        t.user_id AS "userId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.first_name || ' ' || u.last_name AS "fullName",
        u.email,
        u.phone_number AS "phoneNumber",
        u.avatar_url AS "avatarUrl",
        t.employee_id AS "employeeId",
        t.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        f.id AS "facultyId",
        f.name AS "facultyName",
        t.designation,
        t.qualification,
        t.specialization,
        t.joining_date AS "joiningDate",
        t.status,
        (SELECT COUNT(*)::int FROM sections WHERE teacher_id = t.id) AS "assignedSectionsCount",
        t.created_at AS "createdAt",
        t.updated_at AS "updatedAt"
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      JOIN departments d ON d.id = t.department_id
      JOIN faculties f ON f.id = d.faculty_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND t.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (designation) {
      sql += ` AND t.designation ILIKE $${paramIndex++}`;
      params.push(`%${designation}%`);
    }
    if (status) {
      sql += ` AND t.status = $${paramIndex++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (
        t.employee_id ILIKE $${paramIndex} OR 
        u.first_name ILIKE $${paramIndex} OR 
        u.last_name ILIKE $${paramIndex} OR 
        u.email ILIKE $${paramIndex} OR
        t.specialization ILIKE $${paramIndex}
      )`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY t.employee_id ASC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ departmentId, designation, status, search } = {}) {
    let sql = `
      SELECT COUNT(t.id)::int AS total
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      JOIN departments d ON d.id = t.department_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND t.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (designation) {
      sql += ` AND t.designation ILIKE $${paramIndex++}`;
      params.push(`%${designation}%`);
    }
    if (status) {
      sql += ` AND t.status = $${paramIndex++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (
        t.employee_id ILIKE $${paramIndex} OR 
        u.first_name ILIKE $${paramIndex} OR 
        u.last_name ILIKE $${paramIndex} OR 
        u.email ILIKE $${paramIndex} OR
        t.specialization ILIKE $${paramIndex}
      )`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        t.id,
        t.user_id AS "userId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.first_name || ' ' || u.last_name AS "fullName",
        u.email,
        u.phone_number AS "phoneNumber",
        u.avatar_url AS "avatarUrl",
        u.is_active AS "isUserActive",
        t.employee_id AS "employeeId",
        t.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        f.id AS "facultyId",
        f.name AS "facultyName",
        t.designation,
        t.qualification,
        t.specialization,
        t.joining_date AS "joiningDate",
        t.status,
        t.created_at AS "createdAt",
        t.updated_at AS "updatedAt"
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      JOIN departments d ON d.id = t.department_id
      JOIN faculties f ON f.id = d.faculty_id
      WHERE t.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(userId) {
    const sql = `
      SELECT 
        t.id,
        t.user_id AS "userId",
        t.employee_id AS "employeeId",
        t.department_id AS "departmentId",
        d.name AS "departmentName",
        t.designation,
        t.qualification,
        t.specialization,
        t.status
      FROM teachers t
      JOIN departments d ON d.id = t.department_id
      WHERE t.user_id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows[0] || null;
  }

  static async findByEmployeeId(employeeId) {
    const sql = `SELECT id, employee_id FROM teachers WHERE LOWER(employee_id) = LOWER($1)`;
    const result = await query(sql, [employeeId]);
    return result.rows[0] || null;
  }

  static async create({ userId, employeeId, departmentId, designation, qualification, specialization, joiningDate, status }, client) {
    const sql = `
      INSERT INTO teachers (user_id, employee_id, department_id, designation, qualification, specialization, joining_date, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, user_id AS "userId", employee_id AS "employeeId", department_id AS "departmentId",
                designation, qualification, specialization, joining_date AS "joiningDate", status, created_at AS "createdAt"
    `;
    const params = [
      userId,
      employeeId,
      departmentId,
      designation,
      qualification || null,
      specialization || null,
      joiningDate || new Date().toISOString().split('T')[0],
      status || 'active',
    ];
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.departmentId !== undefined) {
      setClauses.push(`department_id = $${index++}`);
      params.push(fields.departmentId);
    }
    if (fields.designation !== undefined) {
      setClauses.push(`designation = $${index++}`);
      params.push(fields.designation);
    }
    if (fields.qualification !== undefined) {
      setClauses.push(`qualification = $${index++}`);
      params.push(fields.qualification);
    }
    if (fields.specialization !== undefined) {
      setClauses.push(`specialization = $${index++}`);
      params.push(fields.specialization);
    }
    if (fields.joiningDate !== undefined) {
      setClauses.push(`joining_date = $${index++}`);
      params.push(fields.joiningDate);
    }
    if (fields.status !== undefined) {
      setClauses.push(`status = $${index++}`);
      params.push(fields.status);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE teachers
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, user_id AS "userId", employee_id AS "employeeId", department_id AS "departmentId",
                designation, qualification, specialization, joining_date AS "joiningDate", status, updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async getAssignedSections(teacherId, sessionId) {
    let sql = `
      SELECT 
        s.id,
        s.id AS "sectionId",
        s.section_name AS "sectionName",
        s.max_capacity AS "maxCapacity",
        s.max_capacity AS "capacity",
        s.status,
        s.status AS "sectionStatus",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        ses.is_active AS "isSessionActive",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = s.id AND status = 'enrolled') AS "enrolledStudentsCount",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = s.id AND status = 'enrolled') AS "enrolledCount",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = s.id AND status = 'enrolled') AS "currentEnrollment",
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
      JOIN academic_sessions ses ON ses.id = s.session_id
      WHERE s.teacher_id = $1
    `;
    const params = [teacherId];

    if (sessionId) {
      sql += ` AND s.session_id = $2`;
      params.push(sessionId);
    }

    sql += ` ORDER BY ses.is_active DESC, ses.start_date DESC, c.course_code ASC`;

    const result = await query(sql, params);
    return result.rows;
  }
}

module.exports = TeachersRepository;
