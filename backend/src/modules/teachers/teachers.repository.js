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
        (
          SELECT COALESCE(SUM(c.credit_hours), 0)::int
          FROM sections s
          JOIN courses c ON c.id = s.course_id
          LEFT JOIN academic_sessions ses ON ses.id = s.session_id
          WHERE s.teacher_id = t.id AND (ses.is_active = TRUE OR ses.id IS NULL OR (SELECT COUNT(*) FROM academic_sessions WHERE is_active = TRUE) = 0)
        ) AS "currentWorkloadHours",
        (
          SELECT COUNT(s.id)::int
          FROM sections s
          LEFT JOIN academic_sessions ses ON ses.id = s.session_id
          WHERE s.teacher_id = t.id AND (ses.is_active = TRUE OR ses.id IS NULL OR (SELECT COUNT(*) FROM academic_sessions WHERE is_active = TRUE) = 0)
        ) AS "activeSectionsCount",
        CASE
          WHEN t.designation ILIKE '%Professor%' AND t.designation NOT ILIKE '%Assistant%' AND t.designation NOT ILIKE '%Associate%' THEN 12
          WHEN t.designation ILIKE '%Associate%' THEN 12
          WHEN t.designation ILIKE '%Assistant%' THEN 15
          WHEN t.designation ILIKE '%Lecturer%' THEN 18
          ELSE 15
        END AS "maxWorkloadHours",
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
        (SELECT COUNT(*)::int FROM sections WHERE teacher_id = t.id) AS "assignedSectionsCount",
        (
          SELECT COALESCE(SUM(c.credit_hours), 0)::int
          FROM sections s
          JOIN courses c ON c.id = s.course_id
          LEFT JOIN academic_sessions ses ON ses.id = s.session_id
          WHERE s.teacher_id = t.id AND (ses.is_active = TRUE OR ses.id IS NULL OR (SELECT COUNT(*) FROM academic_sessions WHERE is_active = TRUE) = 0)
        ) AS "currentWorkloadHours",
        (
          SELECT COUNT(s.id)::int
          FROM sections s
          LEFT JOIN academic_sessions ses ON ses.id = s.session_id
          WHERE s.teacher_id = t.id AND (ses.is_active = TRUE OR ses.id IS NULL OR (SELECT COUNT(*) FROM academic_sessions WHERE is_active = TRUE) = 0)
        ) AS "activeSectionsCount",
        CASE
          WHEN t.designation ILIKE '%Professor%' AND t.designation NOT ILIKE '%Assistant%' AND t.designation NOT ILIKE '%Associate%' THEN 12
          WHEN t.designation ILIKE '%Associate%' THEN 12
          WHEN t.designation ILIKE '%Assistant%' THEN 15
          WHEN t.designation ILIKE '%Lecturer%' THEN 18
          ELSE 15
        END AS "maxWorkloadHours",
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

  static async updateLinkedUser(userId, fields, client) {
    const setClauses = [];
    const params = [userId];
    let index = 2;

    if (fields.firstName !== undefined) {
      setClauses.push(`first_name = $${index++}`);
      params.push(fields.firstName);
    }
    if (fields.lastName !== undefined) {
      setClauses.push(`last_name = $${index++}`);
      params.push(fields.lastName);
    }
    if (fields.phoneNumber !== undefined) {
      setClauses.push(`phone_number = $${index++}`);
      params.push(fields.phoneNumber);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE users
      SET ${setClauses.join(', ')}, updated_at = NOW()
      WHERE id = $1
      RETURNING id, first_name AS "firstName", last_name AS "lastName", phone_number AS "phoneNumber"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async updateUserPassword(userId, passwordHash, client) {
    const sql = `
      UPDATE users
      SET password_hash = $2, updated_at = NOW()
      WHERE id = $1
      RETURNING id, email
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [userId, passwordHash]);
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
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        ses.is_active AS "isSessionActive",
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
        COALESCE(
          (SELECT MODE() WITHIN GROUP (ORDER BY st.current_semester) FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id),
          (CASE 
            WHEN c.course_code ~ '[1-8][0-9]{2}' THEN 
              CASE 
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int = 1 THEN 1
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int = 2 THEN 3
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int = 3 THEN 5
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int >= 4 THEN 7
                ELSE 1
              END
            ELSE 1 
          END),
          1
        )::int AS "semester",
        COALESCE(
          (SELECT SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-') FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id LIMIT 1),
          SUBSTRING(ses.code FROM '^[0-9]{4}'),
          SUBSTRING(ses.name FROM '[0-9]{4}'),
          '2026'
        ) AS "batchYear",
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
      JOIN departments d ON d.id = c.department_id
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

  static async findExistingEmails(emails) {
    if (!emails || emails.length === 0) return [];
    const sql = `
      SELECT LOWER(email) AS email
      FROM users
      WHERE LOWER(email) = ANY($1::text[])
    `;
    const result = await query(sql, [emails.map((e) => e.toLowerCase())]);
    return result.rows.map((r) => r.email);
  }

  static async findExistingEmployeeIds(ids) {
    if (!ids || ids.length === 0) return [];
    const sql = `
      SELECT LOWER(employee_id) AS "employeeId"
      FROM teachers
      WHERE LOWER(employee_id) = ANY($1::text[])
    `;
    const result = await query(sql, [ids.map((id) => id.toLowerCase())]);
    return result.rows.map((r) => r.employeeId);
  }

  static async checkTimetableClash(teacherId, sectionId) {
    const sql = `
      SELECT 
        ts_new.day_of_week AS "dayOfWeek",
        ts_new.start_time AS "startTime",
        ts_new.end_time AS "endTime",
        c_exist.course_code AS "existingCourseCode",
        c_exist.title AS "existingCourseTitle",
        s_exist.section_name AS "existingSectionName"
      FROM timetable_slots ts_new
      JOIN sections s_exist ON s_exist.teacher_id = $1 AND s_exist.id != $2
      JOIN timetable_slots ts_exist ON ts_exist.section_id = s_exist.id
      JOIN courses c_exist ON c_exist.id = s_exist.course_id
      WHERE ts_new.section_id = $2
        AND ts_new.day_of_week = ts_exist.day_of_week
        AND (ts_new.start_time < ts_exist.end_time AND ts_new.end_time > ts_exist.start_time)
      LIMIT 1
    `;
    const result = await query(sql, [teacherId, sectionId]);
    return result.rows[0] || null;
  }

  static async allocateSection(teacherId, sectionId, client) {
    const sql = `
      UPDATE sections
      SET teacher_id = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING id, course_id AS "courseId", session_id AS "sessionId", teacher_id AS "teacherId", section_name AS "sectionName"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [teacherId, sectionId]);
    return result.rows[0] || null;
  }

  static async deallocateSection(teacherId, sectionId, client) {
    const sql = `
      UPDATE sections
      SET teacher_id = NULL, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND teacher_id = $1
      RETURNING id, course_id AS "courseId", section_name AS "sectionName"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [teacherId, sectionId]);
    return result.rows[0] || null;
  }

  static async getUnassignedSections(departmentId) {
    let sql = `
      SELECT 
        s.id,
        s.section_name AS "sectionName",
        s.max_capacity AS "maxCapacity",
        s.status,
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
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
        COALESCE(
          (SELECT MODE() WITHIN GROUP (ORDER BY st.current_semester) FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id),
          (CASE 
            WHEN c.course_code ~ '[1-8][0-9]{2}' THEN 
              CASE 
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int = 1 THEN 1
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int = 2 THEN 3
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int = 3 THEN 5
                WHEN SUBSTRING(c.course_code FROM '([1-8])[0-9]{2}')::int >= 4 THEN 7
                ELSE 1
              END
            ELSE 1 
          END),
          1
        )::int AS "semester",
        COALESCE(
          (SELECT SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-') FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id LIMIT 1),
          SUBSTRING(ses.code FROM '^[0-9]{4}'),
          SUBSTRING(ses.name FROM '[0-9]{4}'),
          '2026'
        ) AS "batchYear",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = s.id AND status = 'enrolled') AS "enrolledCount"
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      JOIN departments d ON d.id = c.department_id
      LEFT JOIN academic_sessions ses ON ses.id = s.session_id
      WHERE s.teacher_id IS NULL AND s.status = 'open'
    `;
    const params = [];
    if (departmentId) {
      sql += ` AND c.department_id = $1`;
      params.push(departmentId);
    }
    sql += ` ORDER BY c.course_code ASC, s.section_name ASC LIMIT 100`;
    const result = await query(sql, params);
    return result.rows;
  }

  static async bulkUpdateStatus(teacherIds, status, departmentId) {
    let sql = `
      UPDATE teachers
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY($2::bigint[])
    `;
    const params = [status, teacherIds];
    if (departmentId) {
      sql += ` AND department_id = $3`;
      params.push(departmentId);
    }
    sql += ` RETURNING id`;
    const result = await query(sql, params);
    return result.rows.map((r) => r.id);
  }

  static async checkDepartmentOwnership(teacherIds, departmentId) {
    const sql = `
      SELECT id FROM teachers
      WHERE id = ANY($1::bigint[]) AND department_id = $2
    `;
    const result = await query(sql, [teacherIds, departmentId]);
    return result.rows.map((r) => r.id);
  }
}

module.exports = TeachersRepository;
