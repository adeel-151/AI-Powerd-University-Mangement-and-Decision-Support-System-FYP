const { query } = require('../../database/pool');

class AttendanceRepository {
  static async listSessions({ limit, offset, sectionId, teacherId, dateFrom, dateTo } = {}) {
    let sql = `
      SELECT 
        att.id,
        att.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        att.teacher_id AS "teacherId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        att.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        att.session_date::text AS "sessionDate",
        att.slot_number AS "slotNumber",
        att.topic_covered AS "topicCovered",
        att.status,
        att.amendment_reason AS "amendmentReason",
        COUNT(rec.id)::int AS "totalRecordsCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'present')::int AS "presentCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'absent')::int AS "absentCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'late')::int AS "lateCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'excused')::int AS "excusedCount",
        att.created_at AS "createdAt"
      FROM attendance_sessions att
      JOIN sections sec ON sec.id = att.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN teachers t ON t.id = att.teacher_id
      JOIN users u ON u.id = t.user_id
      LEFT JOIN rooms r ON r.id = att.room_id
      LEFT JOIN attendance_records rec ON rec.session_id = att.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND att.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (teacherId) {
      sql += ` AND att.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (dateFrom) {
      sql += ` AND att.session_date >= $${paramIndex++}`;
      params.push(dateFrom);
    }
    if (dateTo) {
      sql += ` AND att.session_date <= $${paramIndex++}`;
      params.push(dateTo);
    }

    sql += ` GROUP BY att.id, sec.id, c.id, t.id, u.id, r.id ORDER BY att.session_date DESC, att.slot_number ASC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countSessions({ sectionId, teacherId, dateFrom, dateTo } = {}) {
    let sql = `
      SELECT COUNT(att.id)::int AS total
      FROM attendance_sessions att
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND att.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (teacherId) {
      sql += ` AND att.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (dateFrom) {
      sql += ` AND att.session_date >= $${paramIndex++}`;
      params.push(dateFrom);
    }
    if (dateTo) {
      sql += ` AND att.session_date <= $${paramIndex++}`;
      params.push(dateTo);
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findSessionById(id) {
    const sql = `
      SELECT 
        att.id,
        att.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        att.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        att.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        att.session_date::text AS "sessionDate",
        att.slot_number AS "slotNumber",
        att.topic_covered AS "topicCovered",
        att.status,
        att.amendment_reason AS "amendmentReason",
        att.created_at AS "createdAt",
        att.updated_at AS "updatedAt"
      FROM attendance_sessions att
      JOIN sections sec ON sec.id = att.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN teachers t ON t.id = att.teacher_id
      JOIN users u ON u.id = t.user_id
      LEFT JOIN rooms r ON r.id = att.room_id
      WHERE att.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findSessionBySlot(sectionId, sessionDate, slotNumber) {
    const sql = `
      SELECT id, status FROM attendance_sessions
      WHERE section_id = $1 AND session_date = $2 AND slot_number = $3
    `;
    const result = await query(sql, [sectionId, sessionDate, slotNumber]);
    return result.rows[0] || null;
  }

  static async createSession({ sectionId, teacherId, roomId, sessionDate, slotNumber, topicCovered, status = 'submitted' }, client) {
    const sql = `
      INSERT INTO attendance_sessions (section_id, teacher_id, room_id, session_date, slot_number, topic_covered, status)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id, section_id AS "sectionId", teacher_id AS "teacherId", room_id AS "roomId",
                session_date AS "sessionDate", slot_number AS "slotNumber", topic_covered AS "topicCovered", status, created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      sectionId,
      teacherId,
      roomId || null,
      sessionDate,
      slotNumber,
      topicCovered || null,
      status || 'submitted',
    ]);
    return result.rows[0];
  }

  static async updateSession(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.roomId !== undefined) {
      setClauses.push(`room_id = $${index++}`);
      params.push(fields.roomId);
    }
    if (fields.topicCovered !== undefined) {
      setClauses.push(`topic_covered = $${index++}`);
      params.push(fields.topicCovered);
    }
    if (fields.status !== undefined) {
      setClauses.push(`status = $${index++}`);
      params.push(fields.status);
    }
    if (fields.amendmentReason !== undefined) {
      setClauses.push(`amendment_reason = $${index++}`);
      params.push(fields.amendmentReason);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE attendance_sessions
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, section_id AS "sectionId", teacher_id AS "teacherId", room_id AS "roomId",
                session_date AS "sessionDate", slot_number AS "slotNumber", topic_covered AS "topicCovered", status, amendment_reason AS "amendmentReason", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async deleteSession(id) {
    const sql = `DELETE FROM attendance_sessions WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async getSessionRecords(sessionId) {
    const sql = `
      SELECT 
        rec.id,
        rec.session_id AS "sessionId",
        rec.student_id AS "studentId",
        st.roll_number AS "rollNumber",
        st.registration_no AS "registrationNo",
        u.first_name || ' ' || u.last_name AS "studentName",
        rec.status,
        rec.remarks,
        rec.created_at AS "createdAt",
        rec.updated_at AS "updatedAt"
      FROM attendance_records rec
      JOIN students st ON st.id = rec.student_id
      JOIN users u ON u.id = st.user_id
      WHERE rec.session_id = $1
      ORDER BY st.roll_number ASC
    `;
    const result = await query(sql, [sessionId]);
    return result.rows;
  }

  static async upsertAttendanceRecords(sessionId, records, client) {
    const executeQuery = client ? client.query.bind(client) : query;
    const results = [];

    for (const record of records) {
      const sql = `
        INSERT INTO attendance_records (session_id, student_id, status, remarks)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (session_id, student_id)
        DO UPDATE SET status = EXCLUDED.status, remarks = EXCLUDED.remarks, updated_at = CURRENT_TIMESTAMP
        RETURNING id, session_id AS "sessionId", student_id AS "studentId", status, remarks, updated_at AS "updatedAt"
      `;
      const res = await executeQuery(sql, [sessionId, record.studentId, record.status, record.remarks || null]);
      results.push(res.rows[0]);
    }

    return results;
  }

  static async getSectionAttendanceSummary(sectionId, thresholdPercentage = 75.0) {
    const threshold = Number(thresholdPercentage) || 75.0;
    const sql = `
      SELECT 
        st.id AS "studentId",
        st.user_id AS "userId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        COUNT(att.id)::int AS "totalSessionsHeld",
        COUNT(rec.id) FILTER (WHERE rec.status = 'present')::int AS "presentCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'late')::int AS "lateCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'absent')::int AS "absentCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'excused')::int AS "excusedCount",
        ROUND(
          COALESCE(
            (COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::numeric / 
             NULLIF(COUNT(att.id), 0)) * 100, 
            0
          ), 
          2
        ) AS "attendancePercentage",
        CASE 
          WHEN (
            COALESCE(
              (COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::numeric / 
               NULLIF(COUNT(att.id), 0)) * 100, 
              0
            ) < $2
          ) THEN true 
          ELSE false 
        END AS "isLowAttendanceWarning"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      CROSS JOIN (
        SELECT id FROM attendance_sessions WHERE section_id = $1
      ) att
      LEFT JOIN attendance_records rec ON rec.session_id = att.id AND rec.student_id = st.id
      WHERE e.section_id = $1 AND e.status = 'enrolled'
      GROUP BY st.id, u.id
      ORDER BY st.roll_number ASC
    `;
    const result = await query(sql, [sectionId, threshold]);
    return result.rows;
  }

  static async getStudentAttendanceSummary(studentId, sessionId, thresholdPercentage = 75.0) {
    const threshold = Number(thresholdPercentage) || 75.0;
    const params = [studentId, threshold];
    let paramIndex = 3;

    let sql = `
      SELECT 
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        sec.id AS "sectionId",
        sec.section_name AS "sectionName",
        COUNT(att.id)::int AS "totalLectures",
        COUNT(rec.id) FILTER (WHERE rec.status = 'present')::int AS "presentCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'late')::int AS "lateCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'absent')::int AS "absentCount",
        COUNT(rec.id) FILTER (WHERE rec.status = 'excused')::int AS "excusedCount",
        ROUND(
          COALESCE(
            (COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::numeric / 
             NULLIF(COUNT(att.id), 0)) * 100, 
            0
          ), 
          2
        ) AS "attendancePercentage",
        CASE 
          WHEN (
            COALESCE(
              (COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::numeric / 
               NULLIF(COUNT(att.id), 0)) * 100, 
              0
            ) < $2
          ) THEN true 
          ELSE false 
        END AS "isLowAttendanceWarning"
      FROM enrollments e
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = sec.course_id
      LEFT JOIN attendance_sessions att ON att.section_id = sec.id
      LEFT JOIN attendance_records rec ON rec.session_id = att.id AND rec.student_id = e.student_id
      WHERE e.student_id = $1 AND e.status = 'enrolled'
    `;

    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }

    sql += ` GROUP BY c.id, sec.id ORDER BY c.course_code ASC`;

    const result = await query(sql, params);
    return result.rows;
  }

  static async getSessionSheet(id) {
    const sessionSql = `
      SELECT 
        att.id,
        att.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        COALESCE(p.name, 'Undergraduate Studies') AS "programName",
        COALESCE(p.code, d.code) AS "programCode",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        att.teacher_id AS "teacherId",
        t.employee_id AS "teacherEmployeeId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        u.email AS "teacherEmail",
        att.room_id AS "roomId",
        r.room_number AS "roomNumber",
        r.building,
        att.session_date::text AS "sessionDate",
        att.slot_number AS "slotNumber",
        att.topic_covered AS "topicCovered",
        att.status,
        att.amendment_reason AS "amendmentReason",
        att.created_at AS "createdAt",
        att.updated_at AS "updatedAt"
      FROM attendance_sessions att
      JOIN sections sec ON sec.id = att.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      LEFT JOIN programs p ON p.department_id = d.id
      JOIN teachers t ON t.id = att.teacher_id
      JOIN users u ON u.id = t.user_id
      LEFT JOIN rooms r ON r.id = att.room_id
      WHERE att.id = $1
    `;
    const sessionRes = await query(sessionSql, [id]);
    const session = sessionRes.rows[0];
    if (!session) return null;

    const recordsSql = `
      SELECT 
        rec.id,
        rec.student_id AS "studentId",
        st.roll_number AS "rollNumber",
        st.registration_no AS "registrationNo",
        st.current_semester AS "currentSemester",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        rec.status,
        rec.remarks
      FROM attendance_records rec
      JOIN students st ON st.id = rec.student_id
      JOIN users u ON u.id = st.user_id
      WHERE rec.session_id = $1
      ORDER BY st.roll_number ASC
    `;
    const recordsRes = await query(recordsSql, [id]);
    const records = recordsRes.rows.map((r, idx) => ({
      sNo: idx + 1,
      ...r,
    }));

    const totalStudents = records.length;
    const presentCount = records.filter((r) => r.status === 'present').length;
    const absentCount = records.filter((r) => r.status === 'absent').length;
    const lateCount = records.filter((r) => r.status === 'late').length;
    const excusedCount = records.filter((r) => r.status === 'excused').length;
    const attendancePercentage =
      totalStudents > 0
        ? Number((((presentCount + lateCount) / totalStudents) * 100).toFixed(1))
        : 0;

    return {
      ...session,
      institutionName: 'UNIVERSITY OF AGRICULTURE, PESHAWAR',
      records,
      summary: {
        totalStudents,
        presentCount,
        absentCount,
        lateCount,
        excusedCount,
        attendancePercentage,
      },
    };
  }

  static async getDailySectionReport(sectionId, date) {
    const secSql = `
      SELECT 
        sec.id,
        sec.section_name AS "sectionName",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        COALESCE(p.name, 'Undergraduate Degree Program') AS "programName",
        COALESCE(p.code, d.code) AS "programCode",
        ses.name AS "sessionName",
        ses.code AS "sessionCode"
      FROM sections sec
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      LEFT JOIN programs p ON p.department_id = d.id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      WHERE sec.id = $1
      LIMIT 1
    `;
    const secRes = await query(secSql, [sectionId]);
    const section = secRes.rows[0];
    if (!section) return null;

    const sessionsSql = `
      SELECT 
        att.id AS "sessionId",
        att.slot_number AS "slotNumber",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        u.first_name || ' ' || u.last_name AS "teacherName",
        t.employee_id AS "teacherEmployeeId",
        att.topic_covered AS "topicCovered",
        att.status
      FROM attendance_sessions att
      JOIN sections sec ON sec.id = att.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN teachers t ON t.id = att.teacher_id
      JOIN users u ON u.id = t.user_id
      WHERE att.section_id = $1 AND att.session_date = $2
      ORDER BY att.slot_number ASC
    `;
    const sessionsRes = await query(sessionsSql, [sectionId, date]);
    const sessions = sessionsRes.rows;

    const studentsSql = `
      SELECT 
        st.id AS "studentId",
        st.roll_number AS "rollNumber",
        st.registration_no AS "registrationNo",
        u.first_name || ' ' || u.last_name AS "studentName",
        st.current_semester AS "currentSemester"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      WHERE e.section_id = $1 AND e.status = 'enrolled'
      ORDER BY st.roll_number ASC
    `;
    const studentsRes = await query(studentsSql, [sectionId]);
    const students = studentsRes.rows;

    const recordsBySessionAndStudent = {};
    if (sessions.length > 0) {
      const sessionIds = sessions.map((s) => s.sessionId);
      const recSql = `
        SELECT session_id AS "sessionId", student_id AS "studentId", status, remarks
        FROM attendance_records
        WHERE session_id = ANY($1::bigint[])
      `;
      const recRes = await query(recSql, [sessionIds]);
      recRes.rows.forEach((r) => {
        const key = `${r.sessionId}_${r.studentId}`;
        recordsBySessionAndStudent[key] = r;
      });
    }

    const studentMatrix = students.map((stu, index) => {
      const courseStatuses = {};
      let studentPresentCount = 0;
      const studentTotalLectures = sessions.length;

      sessions.forEach((ses) => {
        const key = `${ses.sessionId}_${stu.studentId}`;
        const rec = recordsBySessionAndStudent[key];
        const status = rec ? rec.status : 'unmarked';
        courseStatuses[ses.courseCode] = {
          sessionId: ses.sessionId,
          slotNumber: ses.slotNumber,
          courseCode: ses.courseCode,
          courseTitle: ses.courseTitle,
          status,
          remarks: rec?.remarks || '',
        };
        if (status === 'present' || status === 'late') {
          studentPresentCount++;
        }
      });

      return {
        sNo: index + 1,
        studentId: stu.studentId,
        rollNumber: stu.rollNumber,
        registrationNo: stu.registrationNo,
        studentName: stu.studentName,
        currentSemester: stu.currentSemester,
        courseStatuses,
        dailyPresentCount: studentPresentCount,
        dailyTotalLectures: studentTotalLectures,
        dailyPercentage:
          studentTotalLectures > 0
            ? Number(((studentPresentCount / studentTotalLectures) * 100).toFixed(1))
            : 0,
      };
    });

    return {
      institutionName: 'UNIVERSITY OF AGRICULTURE, PESHAWAR',
      reportType: 'DAILY_SECTION_ATTENDANCE_REPORT',
      date,
      section,
      sessions,
      studentMatrix,
      totalEnrolled: students.length,
      totalClassesHeld: sessions.length,
    };
  }
}

module.exports = AttendanceRepository;
