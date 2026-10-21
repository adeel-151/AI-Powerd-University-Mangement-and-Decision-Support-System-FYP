const { query } = require('../../database/pool');

class StudentsRepository {
  static async listAll({ limit, offset, programId, departmentId, semester, status, search } = {}) {
    let sql = `
      SELECT 
        s.id,
        s.user_id AS "userId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.first_name || ' ' || u.last_name AS "fullName",
        u.email,
        u.phone_number AS "phoneNumber",
        u.avatar_url AS "avatarUrl",
        s.roll_number AS "rollNumber",
        s.registration_no AS "registrationNo",
        s.program_id AS "programId",
        p.name AS "programName",
        p.code AS "programCode",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        s.current_semester AS "currentSemester",
        s.cgpa,
        s.admission_date AS "admissionDate",
        s.status,
        s.gender,
        s.date_of_birth AS "dateOfBirth",
        s.cnic,
        s.father_name AS "fatherName",
        s.guardian_phone AS "guardianPhone",
        s.address,
        s.city,
        s.admission_quota AS "admissionQuota",
        s.previous_degree AS "previousDegree",
        s.previous_marks_percentage AS "previousMarksPercentage",
        s.previous_gpa AS "previousGpa",
        s.previous_institution AS "previousInstitution",
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt"
      FROM students s
      JOIN users u ON u.id = s.user_id
      JOIN programs p ON p.id = s.program_id
      JOIN departments d ON d.id = p.department_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (programId) {
      sql += ` AND s.program_id = $${paramIndex++}`;
      params.push(programId);
    }
    if (departmentId) {
      sql += ` AND d.id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (semester) {
      sql += ` AND s.current_semester = $${paramIndex++}`;
      params.push(semester);
    }
    if (status) {
      sql += ` AND s.status = $${paramIndex++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (
        s.roll_number ILIKE $${paramIndex} OR 
        s.registration_no ILIKE $${paramIndex} OR 
        u.first_name ILIKE $${paramIndex} OR 
        u.last_name ILIKE $${paramIndex} OR 
        u.email ILIKE $${paramIndex}
      )`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY s.roll_number ASC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({ programId, departmentId, semester, status, search } = {}) {
    let sql = `
      SELECT COUNT(s.id)::int AS total
      FROM students s
      JOIN users u ON u.id = s.user_id
      JOIN programs p ON p.id = s.program_id
      JOIN departments d ON d.id = p.department_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (programId) {
      sql += ` AND s.program_id = $${paramIndex++}`;
      params.push(programId);
    }
    if (departmentId) {
      sql += ` AND d.id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (semester) {
      sql += ` AND s.current_semester = $${paramIndex++}`;
      params.push(semester);
    }
    if (status) {
      sql += ` AND s.status = $${paramIndex++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (
        s.roll_number ILIKE $${paramIndex} OR 
        s.registration_no ILIKE $${paramIndex} OR 
        u.first_name ILIKE $${paramIndex} OR 
        u.last_name ILIKE $${paramIndex} OR 
        u.email ILIKE $${paramIndex}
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
        s.id,
        s.user_id AS "userId",
        u.first_name AS "firstName",
        u.last_name AS "lastName",
        u.first_name || ' ' || u.last_name AS "fullName",
        u.email,
        u.phone_number AS "phoneNumber",
        u.avatar_url AS "avatarUrl",
        u.is_active AS "isUserActive",
        s.roll_number AS "rollNumber",
        s.registration_no AS "registrationNo",
        s.program_id AS "programId",
        p.name AS "programName",
        p.code AS "programCode",
        p.total_semesters AS "programTotalSemesters",
        p.total_credit_hours AS "programTotalCredits",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        f.id AS "facultyId",
        f.name AS "facultyName",
        s.current_semester AS "currentSemester",
        s.cgpa,
        s.admission_date AS "admissionDate",
        s.status,
        s.gender,
        s.date_of_birth AS "dateOfBirth",
        s.cnic,
        s.father_name AS "fatherName",
        s.guardian_phone AS "guardianPhone",
        s.address,
        s.city,
        s.admission_quota AS "admissionQuota",
        s.previous_degree AS "previousDegree",
        s.previous_marks_percentage AS "previousMarksPercentage",
        s.previous_gpa AS "previousGpa",
        s.previous_institution AS "previousInstitution",
        s.created_at AS "createdAt",
        s.updated_at AS "updatedAt"
      FROM students s
      JOIN users u ON u.id = s.user_id
      JOIN programs p ON p.id = s.program_id
      JOIN departments d ON d.id = p.department_id
      JOIN faculties f ON f.id = d.faculty_id
      WHERE s.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async findByUserId(userId) {
    const sql = `
      SELECT 
        s.id,
        s.user_id AS "userId",
        s.roll_number AS "rollNumber",
        s.registration_no AS "registrationNo",
        s.program_id AS "programId",
        p.name AS "programName",
        p.code AS "programCode",
        d.name AS "departmentName",
        s.current_semester AS "currentSemester",
        s.cgpa,
        s.admission_date AS "admissionDate",
        s.status,
        s.gender,
        s.date_of_birth AS "dateOfBirth",
        s.cnic,
        s.father_name AS "fatherName",
        s.guardian_phone AS "guardianPhone",
        s.address,
        s.city,
        s.admission_quota AS "admissionQuota",
        s.previous_degree AS "previousDegree",
        s.previous_marks_percentage AS "previousMarksPercentage",
        s.previous_gpa AS "previousGpa",
        s.previous_institution AS "previousInstitution"
      FROM students s
      JOIN programs p ON p.id = s.program_id
      JOIN departments d ON d.id = p.department_id
      WHERE s.user_id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows[0] || null;
  }

  static async findByRollNumber(rollNumber) {
    const sql = `SELECT id, roll_number FROM students WHERE LOWER(roll_number) = LOWER($1)`;
    const result = await query(sql, [rollNumber]);
    return result.rows[0] || null;
  }

  static async findByRegistrationNo(registrationNo) {
    const sql = `SELECT id, registration_no FROM students WHERE LOWER(registration_no) = LOWER($1)`;
    const result = await query(sql, [registrationNo]);
    return result.rows[0] || null;
  }

  static async create(
    {
      userId,
      rollNumber,
      registrationNo,
      programId,
      currentSemester,
      cgpa,
      admissionDate,
      status,
      gender,
      dateOfBirth,
      cnic,
      fatherName,
      guardianPhone,
      address,
      city,
      admissionQuota,
      previousDegree,
      previousMarksPercentage,
      previousGpa,
      previousInstitution,
    },
    client
  ) {
    const sql = `
      INSERT INTO students (
        user_id, roll_number, registration_no, program_id, current_semester, cgpa,
        admission_date, status, gender, date_of_birth, cnic, father_name, guardian_phone,
        address, city, admission_quota, previous_degree, previous_marks_percentage,
        previous_gpa, previous_institution
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING id, user_id AS "userId", roll_number AS "rollNumber", registration_no AS "registrationNo", 
                program_id AS "programId", current_semester AS "currentSemester", cgpa, 
                admission_date AS "admissionDate", status, gender, date_of_birth AS "dateOfBirth",
                cnic, father_name AS "fatherName", guardian_phone AS "guardianPhone", address, city,
                admission_quota AS "admissionQuota", previous_degree AS "previousDegree",
                previous_marks_percentage AS "previousMarksPercentage", previous_gpa AS "previousGpa",
                previous_institution AS "previousInstitution", created_at AS "createdAt"
    `;
    const params = [
      userId,
      rollNumber,
      registrationNo,
      programId,
      currentSemester || 1,
      cgpa !== undefined && cgpa !== null ? cgpa : 0.0,
      admissionDate || new Date().toISOString().split('T')[0],
      status || 'active',
      gender || null,
      dateOfBirth || null,
      cnic || null,
      fatherName || null,
      guardianPhone || null,
      address || null,
      city || null,
      admissionQuota || 'merit',
      previousDegree || null,
      previousMarksPercentage || null,
      previousGpa || null,
      previousInstitution || null,
    ];
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.rollNumber !== undefined) {
      setClauses.push(`roll_number = $${index++}`);
      params.push(fields.rollNumber);
    }
    if (fields.registrationNo !== undefined) {
      setClauses.push(`registration_no = $${index++}`);
      params.push(fields.registrationNo);
    }
    if (fields.programId !== undefined) {
      setClauses.push(`program_id = $${index++}`);
      params.push(fields.programId);
    }
    if (fields.currentSemester !== undefined) {
      setClauses.push(`current_semester = $${index++}`);
      params.push(fields.currentSemester);
    }
    if (fields.cgpa !== undefined) {
      setClauses.push(`cgpa = $${index++}`);
      params.push(fields.cgpa);
    }
    if (fields.status !== undefined) {
      setClauses.push(`status = $${index++}`);
      params.push(fields.status);
    }
    if (fields.admissionDate !== undefined) {
      setClauses.push(`admission_date = $${index++}`);
      params.push(fields.admissionDate);
    }
    if (fields.gender !== undefined) {
      setClauses.push(`gender = $${index++}`);
      params.push(fields.gender);
    }
    if (fields.dateOfBirth !== undefined) {
      setClauses.push(`date_of_birth = $${index++}`);
      params.push(fields.dateOfBirth);
    }
    if (fields.cnic !== undefined) {
      setClauses.push(`cnic = $${index++}`);
      params.push(fields.cnic);
    }
    if (fields.fatherName !== undefined) {
      setClauses.push(`father_name = $${index++}`);
      params.push(fields.fatherName);
    }
    if (fields.guardianPhone !== undefined) {
      setClauses.push(`guardian_phone = $${index++}`);
      params.push(fields.guardianPhone);
    }
    if (fields.address !== undefined) {
      setClauses.push(`address = $${index++}`);
      params.push(fields.address);
    }
    if (fields.city !== undefined) {
      setClauses.push(`city = $${index++}`);
      params.push(fields.city);
    }
    if (fields.admissionQuota !== undefined) {
      setClauses.push(`admission_quota = $${index++}`);
      params.push(fields.admissionQuota);
    }
    if (fields.previousDegree !== undefined) {
      setClauses.push(`previous_degree = $${index++}`);
      params.push(fields.previousDegree);
    }
    if (fields.previousMarksPercentage !== undefined) {
      setClauses.push(`previous_marks_percentage = $${index++}`);
      params.push(fields.previousMarksPercentage);
    }
    if (fields.previousGpa !== undefined) {
      setClauses.push(`previous_gpa = $${index++}`);
      params.push(fields.previousGpa);
    }
    if (fields.previousInstitution !== undefined) {
      setClauses.push(`previous_institution = $${index++}`);
      params.push(fields.previousInstitution);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE students
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, user_id AS "userId", roll_number AS "rollNumber", registration_no AS "registrationNo",
                program_id AS "programId", current_semester AS "currentSemester", cgpa,
                admission_date AS "admissionDate", status, gender, date_of_birth AS "dateOfBirth",
                cnic, father_name AS "fatherName", guardian_phone AS "guardianPhone", address, city,
                admission_quota AS "admissionQuota", previous_degree AS "previousDegree",
                previous_marks_percentage AS "previousMarksPercentage", previous_gpa AS "previousGpa",
                previous_institution AS "previousInstitution", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async getAcademicSummary(studentId) {
    const summarySql = `
      SELECT 
        s.id AS "studentId",
        s.roll_number AS "rollNumber",
        s.cgpa,
        s.current_semester AS "currentSemester",
        COUNT(e.id)::int AS "totalEnrollments",
        COUNT(e.id) FILTER (WHERE e.status = 'completed')::int AS "completedCourses",
        COALESCE(SUM(c.credit_hours) FILTER (WHERE e.status = 'completed' AND e.grade NOT IN ('F', 'W', 'I')), 0)::int AS "earnedCredits",
        COALESCE(
          json_agg(
            json_build_object(
              'enrollmentId', e.id,
              'courseCode', c.course_code,
              'courseTitle', c.title,
              'creditHours', c.credit_hours,
              'sectionName', sec.section_name,
              'sessionName', ses.name,
              'sessionCode', ses.code,
              'status', e.status,
              'finalNumericScore', e.final_numeric_score,
              'grade', e.grade,
              'gradePoints', e.grade_points
            ) ORDER BY ses.start_date DESC, c.course_code ASC
          ) FILTER (WHERE e.id IS NOT NULL),
          '[]'
        ) AS enrollments
      FROM students s
      LEFT JOIN enrollments e ON e.student_id = s.id
      LEFT JOIN sections sec ON sec.id = e.section_id
      LEFT JOIN courses c ON c.id = sec.course_id
      LEFT JOIN academic_sessions ses ON ses.id = sec.session_id
      WHERE s.id = $1
      GROUP BY s.id
    `;

    const termResultsSql = `
      SELECT 
        str.id,
        str.session_id AS "sessionId",
        ses.name AS "sessionName",
        ses.code AS "sessionCode",
        str.term_gpa AS "termGpa",
        str.cumulative_gpa AS "cumulativeGpa",
        str.earned_credit_hours AS "earnedCreditHours",
        str.academic_standing AS "academicStanding",
        str.status
      FROM student_term_results str
      JOIN academic_sessions ses ON ses.id = str.session_id
      WHERE str.student_id = $1
      ORDER BY ses.start_date ASC
    `;

    const [summaryResult, termResultsResult] = await Promise.all([
      query(summarySql, [studentId]),
      query(termResultsSql, [studentId]).catch(() => ({ rows: [] })),
    ]);

    if (!summaryResult.rows[0]) return null;

    return {
      ...summaryResult.rows[0],
      termResults: termResultsResult.rows || [],
    };
  }

  static async findExistingEmails(emails) {
    if (!emails || emails.length === 0) return [];
    const sql = `SELECT LOWER(email) AS email FROM users WHERE LOWER(email) = ANY($1)`;
    const result = await query(sql, [emails.map((e) => e.toLowerCase())]);
    return result.rows.map((r) => r.email);
  }

  static async findExistingRollsAndRegs(rolls, regs) {
    if ((!rolls || rolls.length === 0) && (!regs || regs.length === 0)) return { rolls: [], regs: [] };
    const sql = `
      SELECT LOWER(roll_number) AS "rollNumber", LOWER(registration_no) AS "registrationNo"
      FROM students
      WHERE LOWER(roll_number) = ANY($1) OR LOWER(registration_no) = ANY($2)
    `;
    const result = await query(sql, [
      (rolls || []).map((r) => r.toLowerCase()),
      (regs || []).map((r) => r.toLowerCase()),
    ]);
    return {
      rolls: result.rows.map((r) => r.rollNumber),
      regs: result.rows.map((r) => r.registrationNo),
    };
  }

  static async bulkUpdateStatus(studentIds, status, client) {
    const sql = `
      UPDATE students
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY($2)
      RETURNING id, status
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [status, studentIds]);
    return result.rows;
  }

  static async bulkAssign(studentIds, { semester, programId }, client) {
    const setClauses = [];
    const params = [studentIds];
    let index = 2;

    if (semester !== undefined) {
      setClauses.push(`current_semester = $${index++}`);
      params.push(semester);
    }
    if (programId !== undefined) {
      setClauses.push(`program_id = $${index++}`);
      params.push(programId);
    }

    if (setClauses.length === 0) return [];

    const sql = `
      UPDATE students
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ANY($1)
      RETURNING id, current_semester AS "currentSemester", program_id AS "programId"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows;
  }

  static async checkDepartmentOwnership(studentIds, departmentId) {
    const sql = `
      SELECT s.id, s.roll_number AS "rollNumber", p.department_id AS "departmentId"
      FROM students s
      JOIN programs p ON p.id = s.program_id
      WHERE s.id = ANY($1) AND p.department_id != $2
    `;
    const result = await query(sql, [studentIds, departmentId]);
    return result.rows;
  }

  /**
   * Fetch current maximum sequence numbers for all departments in a single query
   * Returns a dictionary: { 'CS': 401, 'IT': 650, 'CY': 850, ... }
   */
  static async getAllDepartmentMaxSequences(client = null) {
    const sql = `
      SELECT 
        dept_code,
        COALESCE(MAX(seq), 0) AS max_seq
      FROM (
        SELECT 
          substring(roll_number from 'US-[0-9]{4}-([A-Z]{2})-') as dept_code,
          cast(substring(roll_number from 'US-[0-9]{4}-[A-Z]{2}-([0-9]{5})') as integer) as seq
        FROM students
        WHERE roll_number LIKE 'US-%'
      ) t
      GROUP BY dept_code
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const res = await executeQuery(sql);
    const map = {};
    for (const row of res.rows) {
      if (row.dept_code) {
        map[row.dept_code.toUpperCase()] = parseInt(row.max_seq, 10);
      }
    }
    return map;
  }

  /**
   * Automatically compute next sequential roll number based on department and year
   * Format: US-{YEAR}-{DEPT_CODE}-{5_DIGIT_SEQUENCE} (e.g. US-2023-CY-00684, US-2026-CS-00402)
   */
  static async getNextRollNumber({ programId, departmentId, deptCode, year = new Date().getFullYear() }, client = null) {
    let resolvedDeptCode = deptCode;
    let resolvedDeptName = '';

    const executeQuery = client ? client.query.bind(client) : query;

    // Resolve deptCode if not provided directly
    if (!resolvedDeptCode) {
      if (programId) {
        const progRes = await executeQuery(
          `SELECT d.code, d.name FROM programs p JOIN departments d ON p.department_id = d.id WHERE p.id = $1`,
          [programId]
        );
        if (progRes.rows[0]) {
          resolvedDeptCode = progRes.rows[0].code;
          resolvedDeptName = progRes.rows[0].name;
        }
      } else if (departmentId) {
        const deptRes = await executeQuery(
          `SELECT code, name FROM departments WHERE id = $1`,
          [departmentId]
        );
        if (deptRes.rows[0]) {
          resolvedDeptCode = deptRes.rows[0].code;
          resolvedDeptName = deptRes.rows[0].name;
        }
      }
    }

    if (!resolvedDeptCode) {
      resolvedDeptCode = 'CS';
    }
    resolvedDeptCode = resolvedDeptCode.toUpperCase().trim();

    // Query highest 5-digit sequence for this department code
    const seqSql = `
      SELECT COALESCE(
        MAX(
          CAST(
            substring(s.roll_number from 'US-[0-9]{4}-[A-Z]{2}-([0-9]{5})') AS INTEGER
          )
        ), 0
      ) AS max_seq
      FROM students s
      WHERE s.roll_number LIKE ('US-%-' || $1 || '-%')
    `;
    const seqRes = await executeQuery(seqSql, [resolvedDeptCode]);
    const maxSeq = parseInt(seqRes.rows[0]?.max_seq || 0, 10);
    const nextSeq = maxSeq + 1;
    const formattedSeq = String(nextSeq).padStart(5, '0');
    const rollNumber = `US-${year}-${resolvedDeptCode}-${formattedSeq}`;

    return {
      rollNumber,
      registrationNo: rollNumber,
      departmentCode: resolvedDeptCode,
      departmentName: resolvedDeptName,
      year: String(year),
      currentMaxSequence: maxSeq,
      nextSequence: nextSeq,
    };
  }
}

module.exports = StudentsRepository;
