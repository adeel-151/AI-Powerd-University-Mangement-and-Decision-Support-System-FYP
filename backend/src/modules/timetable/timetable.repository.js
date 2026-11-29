const { query } = require('../../database/pool');

class TimetableRepository {
  static async listSlots({ sectionId, roomId, teacherId, dayOfWeek, departmentId, sessionId, studentId, approvalStatus, includeDrafts = true } = {}) {
    let sql = `
      SELECT 
        ts.id,
        ts.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        COALESCE(
          (SELECT p.name FROM enrollments e JOIN students st ON st.id = e.student_id JOIN programs p ON p.id = st.program_id WHERE e.section_id = sec.id LIMIT 1),
          (SELECT p.name FROM programs p WHERE p.department_id = d.id ORDER BY p.id ASC LIMIT 1),
          d.name
        ) AS "programName",
        COALESCE(
          (SELECT p.code FROM enrollments e JOIN students st ON st.id = e.student_id JOIN programs p ON p.id = st.program_id WHERE e.section_id = sec.id LIMIT 1),
          (SELECT p.code FROM programs p WHERE p.department_id = d.id ORDER BY p.id ASC LIMIT 1),
          d.code
        ) AS "programCode",
        COALESCE(
          (SELECT MODE() WITHIN GROUP (ORDER BY st.current_semester) FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = sec.id),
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
          (SELECT SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-') FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = sec.id LIMIT 1),
          SUBSTRING(ses.code FROM '^[0-9]{4}'),
          SUBSTRING(ses.name FROM '[0-9]{4}'),
          '2026'
        ) AS "batchYear",
        ts.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        r.capacity AS "roomCapacity",
        COALESCE(
          (SELECT COUNT(*) FROM enrollments e WHERE e.section_id = sec.id AND e.status = 'enrolled'),
          sec.max_capacity,
          35
        )::int AS "enrolledCount",
        sec.max_capacity AS "sectionMaxCapacity",
        sec.teacher_id AS "teacherId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ts.day_of_week AS "dayOfWeek",
        ts.start_time AS "startTime",
        ts.end_time AS "endTime",
        ts.approval_status AS "approvalStatus",
        ts.approved_by AS "approvedBy",
        ts.approved_at AS "approvedAt",
        ts.created_at AS "createdAt",
        ts.updated_at AS "updatedAt"
      FROM timetable_slots ts
      JOIN sections sec ON sec.id = ts.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      JOIN rooms r ON r.id = ts.room_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
    `;
    const params = [];
    let paramIndex = 1;

    if (studentId) {
      sql += ` JOIN enrollments e ON e.section_id = sec.id AND e.student_id = $${paramIndex++} AND e.status = 'enrolled'`;
      params.push(studentId);
    }

    sql += ` WHERE 1=1`;

    if (sectionId) {
      sql += ` AND ts.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (roomId) {
      sql += ` AND ts.room_id = $${paramIndex++}`;
      params.push(roomId);
    }
    if (teacherId) {
      sql += ` AND sec.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (dayOfWeek) {
      sql += ` AND ts.day_of_week = $${paramIndex++}`;
      params.push(dayOfWeek);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (approvalStatus) {
      sql += ` AND ts.approval_status = $${paramIndex++}`;
      params.push(approvalStatus);
    } else if (!includeDrafts) {
      sql += ` AND ts.approval_status = 'approved'`;
    }

    sql += ` ORDER BY 
      CASE ts.day_of_week
        WHEN 'monday' THEN 1
        WHEN 'tuesday' THEN 2
        WHEN 'wednesday' THEN 3
        WHEN 'thursday' THEN 4
        WHEN 'friday' THEN 5
        WHEN 'saturday' THEN 6
        WHEN 'sunday' THEN 7
      END,
      ts.start_time ASC
    `;

    const result = await query(sql, params);
    return result.rows;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        ts.id,
        ts.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.department_id AS "departmentId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        ts.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        sec.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        ts.day_of_week AS "dayOfWeek",
        ts.start_time AS "startTime",
        ts.end_time AS "endTime",
        ts.approval_status AS "approvalStatus",
        ts.approved_by AS "approvedBy",
        ts.approved_at AS "approvedAt",
        ts.created_at AS "createdAt",
        ts.updated_at AS "updatedAt"
      FROM timetable_slots ts
      JOIN sections sec ON sec.id = ts.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN rooms r ON r.id = ts.room_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      WHERE ts.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findCollisions({ roomId, teacherId, sectionId, dayOfWeek, startTime, endTime, excludeSlotId }) {
    const collisions = [];

    // 1. Room collision
    const roomSql = `
      SELECT ts.id, r.room_number AS "roomNumber", ts.start_time AS "startTime", ts.end_time AS "endTime"
      FROM timetable_slots ts
      JOIN rooms r ON r.id = ts.room_id
      WHERE ts.room_id = $1
        AND ts.day_of_week = $2
        AND ($3::time < ts.end_time AND $4::time > ts.start_time)
        AND ts.id <> COALESCE($5, 0)
    `;
    const roomRes = await query(roomSql, [roomId, dayOfWeek, startTime, endTime, excludeSlotId || 0]);
    if (roomRes.rows.length > 0) {
      collisions.push({
        type: 'ROOM_COLLISION',
        message: `Room ${roomRes.rows[0].roomNumber} is already occupied between ${roomRes.rows[0].startTime} and ${roomRes.rows[0].endTime} on ${dayOfWeek}.`,
      });
    }

    // 2. Teacher collision (if section has teacher assigned)
    if (teacherId) {
      const teacherSql = `
        SELECT ts.id, u.first_name || ' ' || u.last_name AS "teacherName", ts.start_time AS "startTime", ts.end_time AS "endTime"
        FROM timetable_slots ts
        JOIN sections s ON s.id = ts.section_id
        JOIN teachers t ON t.id = s.teacher_id
        JOIN users u ON u.id = t.user_id
        WHERE s.teacher_id = $1
          AND ts.day_of_week = $2
          AND ($3::time < ts.end_time AND $4::time > ts.start_time)
          AND ts.id <> COALESCE($5, 0)
      `;
      const teacherRes = await query(teacherSql, [teacherId, dayOfWeek, startTime, endTime, excludeSlotId || 0]);
      if (teacherRes.rows.length > 0) {
        collisions.push({
          type: 'TEACHER_COLLISION',
          message: `Teacher ${teacherRes.rows[0].teacherName} is already scheduled for another class between ${teacherRes.rows[0].startTime} and ${teacherRes.rows[0].endTime} on ${dayOfWeek}.`,
        });
      }
    }

    // 3. Section collision (same section scheduled simultaneously)
    const sectionSql = `
      SELECT ts.id, sec.section_name AS "sectionName", ts.start_time AS "startTime", ts.end_time AS "endTime"
      FROM timetable_slots ts
      JOIN sections sec ON sec.id = ts.section_id
      WHERE ts.section_id = $1
        AND ts.day_of_week = $2
        AND ($3::time < ts.end_time AND $4::time > ts.start_time)
        AND ts.id <> COALESCE($5, 0)
    `;
    const sectionRes = await query(sectionSql, [sectionId, dayOfWeek, startTime, endTime, excludeSlotId || 0]);
    if (sectionRes.rows.length > 0) {
      collisions.push({
        type: 'SECTION_COLLISION',
        message: `Section ${sectionRes.rows[0].sectionName} already has a slot scheduled between ${sectionRes.rows[0].startTime} and ${sectionRes.rows[0].endTime} on ${dayOfWeek}.`,
      });
    }

    return collisions;
  }

  static async createSlot({ sectionId, roomId, dayOfWeek, startTime, endTime, approvalStatus = 'approved' }, client) {
    const sql = `
      INSERT INTO timetable_slots (section_id, room_id, day_of_week, start_time, end_time, approval_status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, section_id AS "sectionId", room_id AS "roomId", day_of_week AS "dayOfWeek",
                start_time AS "startTime", end_time AS "endTime", approval_status AS "approvalStatus", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [sectionId, roomId, dayOfWeek, startTime, endTime, approvalStatus || 'approved']);
    return result.rows[0];
  }

  static async updateSlot(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.roomId !== undefined) {
      setClauses.push(`room_id = $${index++}`);
      params.push(fields.roomId);
    }
    if (fields.dayOfWeek !== undefined) {
      setClauses.push(`day_of_week = $${index++}`);
      params.push(fields.dayOfWeek);
    }
    if (fields.startTime !== undefined) {
      setClauses.push(`start_time = $${index++}`);
      params.push(fields.startTime);
    }
    if (fields.endTime !== undefined) {
      setClauses.push(`end_time = $${index++}`);
      params.push(fields.endTime);
    }
    if (fields.approvalStatus !== undefined) {
      setClauses.push(`approval_status = $${index++}`);
      params.push(fields.approvalStatus);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE timetable_slots
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, section_id AS "sectionId", room_id AS "roomId", day_of_week AS "dayOfWeek",
                start_time AS "startTime", end_time AS "endTime", approval_status AS "approvalStatus", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async deleteSlot(id) {
    const sql = `DELETE FROM timetable_slots WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async getWeeklySchedule({ sectionId, roomId, teacherId, studentId, departmentId, includeDrafts = true }) {
    let sql = `
      SELECT 
        ts.id,
        ts.day_of_week AS "dayOfWeek",
        ts.start_time AS "startTime",
        ts.end_time AS "endTime",
        ts.approval_status AS "approvalStatus",
        sec.id AS "sectionId",
        sec.section_name AS "sectionName",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        r.id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        u.first_name || ' ' || u.last_name AS "teacherName"
      FROM timetable_slots ts
      JOIN sections sec ON sec.id = ts.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN rooms r ON r.id = ts.room_id
      LEFT JOIN teachers t ON t.id = sec.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
    `;
    const params = [];
    let paramIndex = 1;

    if (studentId) {
      sql += ` JOIN enrollments e ON e.section_id = sec.id AND e.student_id = $${paramIndex++} AND e.status = 'enrolled'`;
      params.push(studentId);
    }

    sql += ` WHERE 1=1`;

    if (sectionId) {
      sql += ` AND ts.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (roomId) {
      sql += ` AND ts.room_id = $${paramIndex++}`;
      params.push(roomId);
    }
    if (teacherId) {
      sql += ` AND sec.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (!includeDrafts) {
      sql += ` AND ts.approval_status = 'approved'`;
    }

    sql += ` ORDER BY 
      CASE ts.day_of_week
        WHEN 'monday' THEN 1
        WHEN 'tuesday' THEN 2
        WHEN 'wednesday' THEN 3
        WHEN 'thursday' THEN 4
        WHEN 'friday' THEN 5
        WHEN 'saturday' THEN 6
        WHEN 'sunday' THEN 7
      END,
      ts.start_time ASC
    `;

    const result = await query(sql, params);
    return result.rows;
  }

  static async getUnscheduledSections({ departmentId, sessionId, limit = 50 } = {}) {
    let sql = `
      SELECT 
        s.id,
        s.section_name AS "sectionName",
        s.max_capacity AS "maxCapacity",
        s.teacher_id AS "teacherId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        COALESCE(
          (SELECT MODE() WITHIN GROUP (ORDER BY st.current_semester) FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id),
          1
        )::int AS "semester",
        COALESCE(
          (SELECT SUBSTRING(st.roll_number FROM 'US-([0-9]{4})-') FROM enrollments e JOIN students st ON st.id = e.student_id WHERE e.section_id = s.id LIMIT 1),
          SUBSTRING(ses.code FROM '^[0-9]{4}'),
          '2026'
        ) AS "batchYear"
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN academic_sessions ses ON ses.id = s.session_id
      LEFT JOIN teachers t ON t.id = s.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      LEFT JOIN timetable_slots ts ON ts.section_id = s.id
      WHERE ts.id IS NULL
    `;
    const params = [];
    let pIdx = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${pIdx++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND s.session_id = $${pIdx++}`;
      params.push(sessionId);
    }

    sql += ` ORDER BY s.id ASC LIMIT $${pIdx++}`;
    params.push(limit);

    const result = await query(sql, params);
    return result.rows;
  }

  static async getAvailableRooms({ minCapacity = 30 } = {}) {
    const sql = `
      SELECT id, room_number AS "roomNumber", building, capacity
      FROM rooms
      WHERE capacity >= $1
      ORDER BY capacity ASC, room_number ASC
    `;
    const result = await query(sql, [minCapacity]);
    return result.rows;
  }

  static async bulkCreateSlots(slots, client, approvalStatus = 'approved') {
    if (!slots || slots.length === 0) return [];
    const values = [];
    const params = [];
    let pIdx = 1;

    for (const slot of slots) {
      values.push(`($${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++}, $${pIdx++})`);
      params.push(
        slot.sectionId,
        slot.roomId,
        slot.dayOfWeek,
        slot.startTime,
        slot.endTime,
        slot.approvalStatus || approvalStatus
      );
    }

    const sql = `
      INSERT INTO timetable_slots (section_id, room_id, day_of_week, start_time, end_time, approval_status)
      VALUES ${values.join(', ')}
      RETURNING id, section_id AS "sectionId", room_id AS "roomId", day_of_week AS "dayOfWeek",
                start_time AS "startTime", end_time AS "endTime", approval_status AS "approvalStatus"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows;
  }

  static async approveSlots({ slotIds = null, departmentId = null, sessionId = null, approvalStatus = 'approved', approvedBy = null } = {}) {
    const params = [approvalStatus, approvedBy];
    let idx = 3;
    const conditions = [];

    if (Array.isArray(slotIds) && slotIds.length > 0) {
      conditions.push(`ts.id = ANY($${idx++}::bigint[])`);
      params.push(slotIds);
    } else {
      conditions.push(`ts.approval_status = 'draft'`);
    }

    if (departmentId) {
      conditions.push(`c.department_id = $${idx++}`);
      params.push(departmentId);
    }
    if (sessionId) {
      conditions.push(`sec.session_id = $${idx++}`);
      params.push(sessionId);
    }

    const sql = `
      UPDATE timetable_slots ts
      SET approval_status = $1,
          approved_by = $2,
          approved_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      FROM sections sec
      JOIN courses c ON c.id = sec.course_id
      WHERE ts.section_id = sec.id
        AND ${conditions.join(' AND ')}
      RETURNING ts.id, ts.section_id AS "sectionId", ts.approval_status AS "approvalStatus", ts.approved_at AS "approvedAt"
    `;
    const result = await query(sql, params);
    return result.rows;
  }
}

module.exports = TimetableRepository;
