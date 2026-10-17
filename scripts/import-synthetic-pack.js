const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });
const { pool, query } = require('../backend/src/database/pool');

/**
 * UniSmart AI - High-Performance Synthetic Data Pack Importer
 * Full Application Integration (Option 2)
 */

const DATA_PACK_DIR = path.resolve(__dirname, '../database/unismart_ai_data_pack');
const CSV_DIR = path.join(DATA_PACK_DIR, 'csv');

// Fast CSV Parser
function parseCSV(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`CSV file not found: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  function parseLine(text) {
    const values = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        if (inQuotes && text[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(cur.trim());
        cur = '';
      } else {
        cur += char;
      }
    }
    values.push(cur.trim());
    return values;
  }

  const header = parseLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseLine(lines[i]);
    if (vals.length === header.length) {
      const obj = {};
      for (let j = 0; j < header.length; j++) {
        obj[header[j]] = vals[j];
      }
      rows.push(obj);
    }
  }
  return rows;
}

// Chunk helper for batch insertions
function chunkArray(array, size) {
  const result = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

async function runImport() {
  console.log('================================================================');
  console.log('🚀 UniSmart AI - Synthetic Data Pack Full Integration (Option 2)');
  console.log('================================================================');
  console.log(`Source directory: ${DATA_PACK_DIR}\n`);

  if (!fs.existsSync(DATA_PACK_DIR)) {
    console.error(`❌ Data pack folder not found at ${DATA_PACK_DIR}`);
    process.exit(1);
  }

  const startTime = Date.now();
  const client = await pool.connect();

  try {
    // -------------------------------------------------------------------------
    // 0. Pre-generate shared password hash
    // -------------------------------------------------------------------------
    console.log('⏳ [0/14] Pre-generating secure bcrypt password hash for Demo@12345...');
    const defaultPasswordHash = await bcrypt.hash('Demo@12345', 10);
    console.log('✅ Password hash generated.\n');

    // -------------------------------------------------------------------------
    // 1. Ensure Top-level Faculty & Import Departments
    // -------------------------------------------------------------------------
    console.log('⏳ [1/14] Importing Faculties & Departments...');
    await client.query(`
      INSERT INTO faculties (id, name, code, description)
      VALUES (1, 'Faculty of Computing & Information Technology', 'FCIT', 'Primary computing faculty')
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
    `);

    const deptRows = parseCSV(path.join(CSV_DIR, 'departments.csv'));
    for (const d of deptRows) {
      await client.query(
        `
        INSERT INTO departments (id, faculty_id, name, code, office_location, contact_email)
        VALUES ($1, 1, $2, $3, $4, $5)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          code = EXCLUDED.code,
          office_location = EXCLUDED.office_location,
          contact_email = EXCLUDED.contact_email;
      `,
        [d.department_id, d.name, d.code, d.office_location, d.contact_email]
      );
    }
    console.log(`✅ Loaded ${deptRows.length} departments (CS, IT, CY, AI, SE, DS).\n`);

    // -------------------------------------------------------------------------
    // 2. Import Degree Programs & Academic Sessions
    // -------------------------------------------------------------------------
    console.log('⏳ [2/14] Importing Degree Programs & Academic Sessions...');
    const programRows = parseCSV(path.join(CSV_DIR, 'degree_programs.csv'));
    for (const p of programRows) {
      await client.query(
        `
        INSERT INTO programs (id, department_id, name, code, degree_level, total_semesters, total_credit_hours)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          code = EXCLUDED.code,
          total_credit_hours = EXCLUDED.total_credit_hours;
      `,
        [
          p.program_id,
          p.department_id,
          p.name,
          p.code,
          p.degree_level,
          p.total_semesters,
          p.required_credit_hours,
        ]
      );
    }

    const termRows = parseCSV(path.join(CSV_DIR, 'academic_terms.csv'));
    for (const t of termRows) {
      const isCurrent = t.is_current === 'True' || t.is_current === 'true' || t.term_code === '2026-FALL';
      await client.query(
        `
        INSERT INTO academic_sessions (id, name, code, start_date, end_date, is_active)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          code = EXCLUDED.code,
          start_date = EXCLUDED.start_date,
          end_date = EXCLUDED.end_date,
          is_active = EXCLUDED.is_active;
      `,
        [t.term_id, t.name, t.term_code, t.start_date, t.end_date, isCurrent]
      );
    }
    console.log(`✅ Loaded ${programRows.length} degree programs and ${termRows.length} academic terms.\n`);

    // -------------------------------------------------------------------------
    // 3. Import Demo Accounts into Users, User Roles & Settings
    // -------------------------------------------------------------------------
    console.log('⏳ [3/14] Importing 1,567 Demo Accounts into Auth & User Tables...');
    const accountRows = parseCSV(path.join(DATA_PACK_DIR, 'demo_accounts.csv'));

    // Role mapping: SUPER_ADMIN = 1, DEPARTMENT_ADMIN = 2, TEACHER = 3, STUDENT = 4
    const roleMap = {
      SUPER_ADMIN: 1,
      DEPARTMENT_ADMIN: 2,
      TEACHER: 3,
      STUDENT: 4,
    };

    // User Batch Insert
    const userChunks = chunkArray(accountRows, 300);
    for (const chunk of userChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      chunk.forEach((acc) => {
        const parts = (acc.display_name || '').split(' ');
        const firstName = parts[0] || 'User';
        const lastName = parts.slice(1).join(' ') || 'Demo';
        values.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, true)`);
        params.push(acc.email, defaultPasswordHash, firstName, lastName, '+92-300-5550000');
      });

      await client.query(
        `
        INSERT INTO users (email, password_hash, first_name, last_name, phone_number, is_active)
        VALUES ${values.join(', ')}
        ON CONFLICT (email) DO UPDATE SET
          password_hash = EXCLUDED.password_hash,
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name;
      `,
        params
      );
    }

    // Query user IDs
    const usersRes = await client.query('SELECT id, email FROM users;');
    const emailToUserId = new Map(usersRes.rows.map((r) => [r.email.toLowerCase(), r.id]));

    // User Roles & Settings batch insert
    const roleValues = [];
    const roleParams = [];
    let rIdx = 1;

    for (const acc of accountRows) {
      const uId = emailToUserId.get(acc.email.toLowerCase());
      const rId = roleMap[acc.role] || 4;
      if (uId) {
        roleValues.push(`($${rIdx++}, $${rIdx++})`);
        roleParams.push(uId, rId);
      }
    }

    const roleChunks = chunkArray(roleParams, 600); // 300 pairs
    for (let c = 0; c < roleChunks.length; c++) {
      const pairs = [];
      for (let i = 0; i < roleChunks[c].length; i += 2) {
        pairs.push(`($${i + 1}, $${i + 2})`);
      }
      await client.query(
        `
        INSERT INTO user_roles (user_id, role_id)
        VALUES ${pairs.join(', ')}
        ON CONFLICT DO NOTHING;
      `,
        roleChunks[c]
      );
    }

    console.log(`✅ Loaded ${accountRows.length} users and role mappings.\n`);

    // -------------------------------------------------------------------------
    // 4. Import Teachers (60 Faculty Members)
    // -------------------------------------------------------------------------
    console.log('⏳ [4/14] Importing Teachers...');
    const teacherRows = parseCSV(path.join(CSV_DIR, 'teachers.csv'));
    for (const t of teacherRows) {
      const userId = emailToUserId.get(t.email.toLowerCase());
      if (userId) {
        await client.query(
          `
          INSERT INTO teachers (id, user_id, employee_id, department_id, designation, qualification, specialization, joining_date, status)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          ON CONFLICT (id) DO UPDATE SET
            user_id = EXCLUDED.user_id,
            employee_id = EXCLUDED.employee_id,
            department_id = EXCLUDED.department_id,
            designation = EXCLUDED.designation,
            qualification = EXCLUDED.qualification,
            specialization = EXCLUDED.specialization;
        `,
          [
            t.teacher_id,
            userId,
            t.employee_code,
            t.department_id,
            t.designation,
            t.qualification,
            t.specialization,
            t.hire_date || '2022-01-01',
            t.employment_status || 'active',
          ]
        );
      }
    }
    console.log(`✅ Loaded ${teacherRows.length} faculty profiles.\n`);

    // -------------------------------------------------------------------------
    // 5. Import Students (1,500 Students)
    // -------------------------------------------------------------------------
    console.log('⏳ [5/14] Importing Students (1,500 Profiles)...');
    const studentRows = parseCSV(path.join(CSV_DIR, 'students.csv'));
    const studentChunks = chunkArray(studentRows, 300);

    for (const chunk of studentChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const s of chunk) {
        const userId = emailToUserId.get(s.email.toLowerCase());
        if (userId) {
          const status = ['active', 'suspended', 'graduated', 'withdrawn', 'on_leave'].includes(s.status)
            ? s.status
            : 'active';

          values.push(
            `($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`
          );
          params.push(
            s.student_id,
            userId,
            s.student_number,
            s.student_number, // registration_no
            s.program_id,
            parseInt(s.current_semester, 10) || 1,
            3.5, // initial CGPA placeholder, will be synced with term results
            s.enrollment_date || '2022-09-01',
            status
          );
        }
      }

      if (values.length > 0) {
        await client.query(
          `
          INSERT INTO students (id, user_id, roll_number, registration_no, program_id, current_semester, cgpa, admission_date, status)
          VALUES ${values.join(', ')}
          ON CONFLICT (id) DO UPDATE SET
            roll_number = EXCLUDED.roll_number,
            registration_no = EXCLUDED.registration_no,
            program_id = EXCLUDED.program_id,
            current_semester = EXCLUDED.current_semester,
            status = EXCLUDED.status;
        `,
          params
        );
      }
    }
    console.log(`✅ Loaded ${studentRows.length} student academic profiles.\n`);

    // -------------------------------------------------------------------------
    // 6. Import Courses & Prerequisites
    // -------------------------------------------------------------------------
    console.log('⏳ [6/14] Importing Course Catalog (288 Courses) & Prerequisites...');
    const courseRows = parseCSV(path.join(CSV_DIR, 'courses.csv'));
    const courseChunks = chunkArray(courseRows, 100);

    for (const chunk of courseChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const c of chunk) {
        const credit = parseFloat(c.credit_hours) || 3;
        const lecture = credit >= 4 ? 3 : credit;
        const lab = credit >= 4 ? 1 : 0;

        values.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        params.push(
          c.course_id,
          c.course_code,
          c.course_name,
          credit,
          lecture,
          lab,
          c.department_id,
          c.description
        );
      }

      await client.query(
        `
        INSERT INTO courses (id, course_code, title, credit_hours, lecture_hours, lab_hours, department_id, description)
        VALUES ${values.join(', ')}
        ON CONFLICT (id) DO UPDATE SET
          course_code = EXCLUDED.course_code,
          title = EXCLUDED.title,
          credit_hours = EXCLUDED.credit_hours,
          department_id = EXCLUDED.department_id;
      `,
        params
      );
    }

    const prereqRows = parseCSV(path.join(CSV_DIR, 'course_prerequisites.csv'));
    for (const pr of prereqRows) {
      await client.query(
        `
        INSERT INTO course_prerequisites (course_id, prerequisite_course_id)
        VALUES ($1, $2)
        ON CONFLICT DO NOTHING;
      `,
        [pr.course_id, pr.prerequisite_course_id]
      );
    }
    console.log(`✅ Loaded ${courseRows.length} courses and ${prereqRows.length} prerequisites.\n`);

    // -------------------------------------------------------------------------
    // 7. Physical Rooms & Sections (Course Offerings)
    // -------------------------------------------------------------------------
    console.log('⏳ [7/14] Importing Physical Rooms & Course Offerings (4,752 Sections)...');
    
    // Temporarily disable triggers and clean child operational tables for clean ID preservation
    await client.query(`
      TRUNCATE TABLE 
        attendance_records, 
        attendance_sessions, 
        submissions, 
        assignments, 
        results, 
        exams, 
        timetable_slots, 
        enrollments, 
        sections,
        fee_payments,
        fee_invoices,
        student_term_results,
        ai_risk_assessments
      CASCADE;
    `);

    await client.query('ALTER TABLE enrollments DISABLE TRIGGER ALL;');
    await client.query('ALTER TABLE timetable_slots DISABLE TRIGGER ALL;');
    await client.query('ALTER TABLE attendance_records DISABLE TRIGGER ALL;');
    await client.query('ALTER TABLE attendance_sessions DISABLE TRIGGER ALL;');

    const offeringRows = parseCSV(path.join(CSV_DIR, 'course_offerings.csv'));

    // Extract unique room codes
    const roomCodes = [...new Set(offeringRows.map((o) => o.room_code).filter(Boolean))];
    for (const rCode of roomCodes) {
      const isLab = rCode.toLowerCase().includes('lab');
      await client.query(
        `
        INSERT INTO rooms (room_number, building, floor, capacity, room_type)
        VALUES ($1, 'Computing Complex', 1, 50, $2)
        ON CONFLICT (building, room_number) DO NOTHING;
      `,
        [rCode, isLab ? 'lab' : 'lecture_hall']
      );
    }

    const roomsRes = await client.query('SELECT id, room_number FROM rooms;');
    const roomCodeToId = new Map(roomsRes.rows.map((r) => [r.room_number, r.id]));

    // Offerings / Sections batch insert
    const offeringChunks = chunkArray(offeringRows, 400);
    for (const chunk of offeringChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const o of chunk) {
        // Map status: if 'completed' -> 'closed'
        const secStatus = o.status === 'open' ? 'open' : 'closed';
        values.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        params.push(
          o.offering_id,
          o.course_id,
          o.term_id,
          o.teacher_id,
          o.section_code,
          parseInt(o.capacity, 10) || 40,
          secStatus
        );
      }

      await client.query(
        `
        INSERT INTO sections (id, course_id, session_id, teacher_id, section_name, max_capacity, status)
        VALUES ${values.join(', ')}
        ON CONFLICT (id) DO UPDATE SET
          course_id = EXCLUDED.course_id,
          session_id = EXCLUDED.session_id,
          teacher_id = EXCLUDED.teacher_id,
          section_name = EXCLUDED.section_name,
          status = EXCLUDED.status;
      `,
        params
      );
    }
    console.log(`✅ Loaded ${offeringRows.length} course sections/offerings.\n`);

    // -------------------------------------------------------------------------
    // 8. Timetable Slots for Active Term (Fall 2026)
    // -------------------------------------------------------------------------
    console.log('⏳ [8/14] Generating Timetable Slots for Active Fall 2026 Offerings...');
    const fallOfferings = offeringRows.filter((o) => String(o.term_id) === '9');
    let insertedSlots = 0;

    for (const o of fallOfferings) {
      const rId = roomCodeToId.get(o.room_code) || 1;
      const days = (o.meeting_days || 'Mon/Wed')
        .split('/')
        .map((d) => {
          const low = d.trim().toLowerCase();
          if (low === 'mon') return 'monday';
          if (low === 'tue') return 'tuesday';
          if (low === 'wed') return 'wednesday';
          if (low === 'thu') return 'thursday';
          if (low === 'fri') return 'friday';
          return 'monday';
        });

      for (const day of days) {
        try {
          await client.query(
            `
            INSERT INTO timetable_slots (section_id, room_id, day_of_week, start_time, end_time)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (room_id, day_of_week, start_time) DO NOTHING;
          `,
            [o.offering_id, rId, day, `${o.start_time}:00`, `${o.end_time}:00`]
          );
          insertedSlots++;
        } catch (e) {
          // ignore collision constraint in demo import
        }
      }
    }
    console.log(`✅ Loaded ${insertedSlots} weekly timetable slots.\n`);

    // -------------------------------------------------------------------------
    // 9. Student Course Enrollments (43,320 rows) & Course Results
    // -------------------------------------------------------------------------
    console.log('⏳ [9/14] Importing Student Course Enrollments (43,320 Rows) & Grades...');
    const enrollmentRows = parseCSV(path.join(CSV_DIR, 'student_course_enrollments.csv'));
    const resultRows = parseCSV(path.join(CSV_DIR, 'course_results.csv'));

    const resultsMap = new Map();
    for (const r of resultRows) {
      resultsMap.set(r.enrollment_id, {
        score: parseFloat(r.total_marks) || null,
        grade: r.letter_grade || null,
        points: parseFloat(r.grade_points) || null,
      });
    }

    const enrollmentChunks = chunkArray(enrollmentRows, 500);
    let enrProgress = 0;

    for (const chunk of enrollmentChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const e of chunk) {
        const res = resultsMap.get(e.enrollment_id) || {};
        const status = ['enrolled', 'dropped', 'completed', 'withdrawn'].includes(e.status)
          ? e.status
          : 'enrolled';

        values.push(
          `($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`
        );
        params.push(
          e.enrollment_id,
          e.student_id,
          e.offering_id,
          e.enrolled_at || '2022-09-01 09:00:00+05',
          status,
          res.score !== undefined ? res.score : null,
          res.grade !== undefined ? res.grade : null,
          res.points !== undefined ? res.points : null
        );
      }

      await client.query(
        `
        INSERT INTO enrollments (id, student_id, section_id, enrollment_date, status, final_numeric_score, grade, grade_points)
        VALUES ${values.join(', ')}
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          final_numeric_score = EXCLUDED.final_numeric_score,
          grade = EXCLUDED.grade,
          grade_points = EXCLUDED.grade_points;
      `,
        params
      );

      enrProgress += chunk.length;
      if (enrProgress % 10000 === 0 || enrProgress === enrollmentRows.length) {
        console.log(`   ... ${enrProgress} / ${enrollmentRows.length} enrollments processed`);
      }
    }
    console.log(`✅ Loaded ${enrollmentRows.length} course enrollments with grade assignments.\n`);

    // -------------------------------------------------------------------------
    // 10. Student Term Results & CGPA Sync (7,171 Rows)
    // -------------------------------------------------------------------------
    console.log('⏳ [10/14] Importing Student Term Results & Computing CGPAs...');
    const termResultRows = parseCSV(path.join(CSV_DIR, 'student_term_results.csv'));
    const trChunks = chunkArray(termResultRows, 500);

    for (const chunk of trChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const tr of chunk) {
        values.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        params.push(
          tr.student_id,
          tr.term_id,
          parseFloat(tr.term_gpa) || 0,
          parseFloat(tr.cumulative_gpa) || 0,
          parseFloat(tr.earned_credit_hours) || 0,
          tr.academic_standing || 'Good Standing',
          tr.status || 'finalized'
        );
      }

      await client.query(
        `
        INSERT INTO student_term_results (student_id, session_id, term_gpa, cumulative_gpa, earned_credit_hours, academic_standing, status)
        VALUES ${values.join(', ')}
        ON CONFLICT (student_id, session_id) DO UPDATE SET
          term_gpa = EXCLUDED.term_gpa,
          cumulative_gpa = EXCLUDED.cumulative_gpa,
          earned_credit_hours = EXCLUDED.earned_credit_hours,
          academic_standing = EXCLUDED.academic_standing;
      `,
        params
      );
    }

    // Sync student CGPA with their latest term cumulative GPA
    await client.query(`
      UPDATE students s
      SET cgpa = sub.cumulative_gpa
      FROM (
        SELECT DISTINCT ON (student_id) student_id, cumulative_gpa
        FROM student_term_results
        ORDER BY student_id, session_id DESC
      ) sub
      WHERE s.id = sub.student_id;
    `);
    console.log(`✅ Loaded ${termResultRows.length} term results and synchronized all 1,500 student CGPAs.\n`);

    // -------------------------------------------------------------------------
    // 11. Attendance Sessions & Records (57,162 Rows)
    // -------------------------------------------------------------------------
    console.log('⏳ [11/14] Importing Lecture Roll Calls & Attendance Records (57,162 Rows)...');
    const attRows = parseCSV(path.join(CSV_DIR, 'attendance_records.csv'));

    // Cache enrollment -> (student_id, section_id)
    const enrMapRes = await client.query('SELECT id, student_id, section_id FROM enrollments;');
    const enrToSecStud = new Map(enrMapRes.rows.map((r) => [String(r.id), r]));

    // Find distinct (section_id, class_date) to form sessions
    const sectionTeacherRes = await client.query('SELECT id, teacher_id FROM sections;');
    const secToTeacher = new Map(sectionTeacherRes.rows.map((r) => [String(r.id), r.teacher_id]));

    const sessionKeys = new Map();
    for (const a of attRows) {
      const enr = enrToSecStud.get(String(a.enrollment_id));
      if (enr) {
        const key = `${enr.section_id}_${a.class_date}`;
        if (!sessionKeys.has(key)) {
          sessionKeys.set(key, { sectionId: enr.section_id, date: a.class_date });
        }
      }
    }

    // Create attendance_sessions
    const sessionList = Array.from(sessionKeys.values());
    const sessChunks = chunkArray(sessionList, 400);

    for (const chunk of sessChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const s of chunk) {
        const tId = secToTeacher.get(String(s.sectionId)) || 1;
        values.push(`($${idx++}, $${idx++}, $${idx++}, 1, 'Regular Lecture Topic')`);
        params.push(s.sectionId, tId, s.date);
      }

      await client.query(
        `
        INSERT INTO attendance_sessions (section_id, teacher_id, session_date, slot_number, topic_covered)
        VALUES ${values.join(', ')}
        ON CONFLICT (section_id, session_date, slot_number) DO NOTHING;
      `,
        params
      );
    }

    const sessRes = await client.query("SELECT id, section_id, to_char(session_date, 'YYYY-MM-DD') AS s_date FROM attendance_sessions;");
    const sessionKeyToId = new Map(
      sessRes.rows.map((r) => [`${r.section_id}_${r.s_date}`, r.id])
    );

    // Insert attendance_records
    const attChunks = chunkArray(attRows, 500);
    let attProgress = 0;

    for (const chunk of attChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const a of chunk) {
        const enr = enrToSecStud.get(String(a.enrollment_id));
        if (enr) {
          const sessId = sessionKeyToId.get(`${enr.section_id}_${a.class_date}`);
          if (sessId) {
            const status = ['present', 'absent', 'late', 'excused'].includes(a.status) ? a.status : 'present';
            values.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++})`);
            params.push(sessId, enr.student_id, status, a.minutes_late > 0 ? `Late by ${a.minutes_late}m` : null);
          }
        }
      }

      if (values.length > 0) {
        await client.query(
          `
          INSERT INTO attendance_records (session_id, student_id, status, remarks)
          VALUES ${values.join(', ')}
          ON CONFLICT (session_id, student_id) DO UPDATE SET
            status = EXCLUDED.status,
            remarks = EXCLUDED.remarks;
        `,
          params
        );
      }

      attProgress += chunk.length;
      if (attProgress % 15000 === 0 || attProgress === attRows.length) {
        console.log(`   ... ${attProgress} / ${attRows.length} attendance records processed`);
      }
    }
    console.log(`✅ Loaded ${sessionList.length} roll call sessions and ${attRows.length} individual attendance records.\n`);

    // -------------------------------------------------------------------------
    // 11.5. Assessments (Assignments & Exams) + Marks (Submissions & Results)
    // -------------------------------------------------------------------------
    console.log('⏳ [11.5/14] Importing Assessments (Assignments & Exams) & Marks...');
    const assessRows = parseCSV(path.join(CSV_DIR, 'assessments.csv'));
    const markRows = parseCSV(path.join(CSV_DIR, 'assessment_marks.csv'));

    const assessMeta = new Map();
    const assignValues = [];
    const examValues = [];

    for (const a of assessRows) {
      const tId = secToTeacher.get(String(a.offering_id)) || 1;
      const maxM = parseFloat(a.max_marks) || 100;
      const weight = parseFloat(a.weight_percent) || 20;

      assessMeta.set(String(a.assessment_id), {
        type: a.assessment_type,
        offeringId: a.offering_id,
        maxMarks: maxM,
      });

      if (a.assessment_type === 'quiz' || a.assessment_type === 'assignment') {
        assignValues.push([
          a.assessment_id,
          a.offering_id,
          tId,
          a.title,
          `Coursework evaluation for ${a.title}`,
          a.due_date || '2026-10-25',
          maxM,
        ]);
      } else {
        const examType = a.assessment_type === 'final' ? 'final' : 'midterm';
        examValues.push([
          a.assessment_id,
          a.offering_id,
          examType,
          a.title,
          a.due_date || '2026-11-15',
          '09:00:00',
          '12:00:00',
          maxM,
          weight,
          true,
        ]);
      }
    }

    // Insert assignments
    const assignChunks = chunkArray(assignValues, 300);
    for (const chunk of assignChunks) {
      const vals = [];
      const par = [];
      let idx = 1;
      for (const row of chunk) {
        vals.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        par.push(...row);
      }
      await client.query(
        `INSERT INTO assignments (id, section_id, teacher_id, title, description, due_date, max_marks)
         VALUES ${vals.join(', ')}
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;`,
        par
      );
    }

    // Insert exams
    const examChunks = chunkArray(examValues, 300);
    for (const chunk of examChunks) {
      const vals = [];
      const par = [];
      let idx = 1;
      for (const row of chunk) {
        vals.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        par.push(...row);
      }
      await client.query(
        `INSERT INTO exams (id, section_id, exam_type, title, exam_date, start_time, end_time, total_marks, weightage_percent, is_published)
         VALUES ${vals.join(', ')}
         ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;`,
        par
      );
    }
    console.log(`✅ Loaded ${assignValues.length} assignments and ${examValues.length} examinations.`);

    // Submissions and Exam Results from assessment_marks.csv
    console.log('⏳ Importing Student Work Submissions & Examination Scores...');
    const markChunks = chunkArray(markRows, 500);
    let mCount = 0;
    for (const chunk of markChunks) {
      const sVals = [];
      const sPar = [];
      let sIdx = 1;

      const rVals = [];
      const rPar = [];
      let rIdx = 1;

      for (const m of chunk) {
        const meta = assessMeta.get(String(m.assessment_id));
        const enr = enrToSecStud.get(String(m.enrollment_id));
        if (meta && enr) {
          const score = Math.min(parseFloat(m.marks_obtained) || 0, meta.maxMarks);
          if (meta.type === 'quiz' || meta.type === 'assignment') {
            sVals.push(`($${sIdx++}, $${sIdx++}, $${sIdx++}, 'graded', $${sIdx++})`);
            sPar.push(m.assessment_id, enr.student_id, score, m.graded_at || '2026-10-10');
          } else {
            rVals.push(`($${rIdx++}, $${rIdx++}, $${rIdx++}, 'Grade Recorded')`);
            rPar.push(m.assessment_id, enr.student_id, score);
          }
        }
      }

      if (sVals.length > 0) {
        await client.query(
          `INSERT INTO submissions (assignment_id, student_id, marks_obtained, status, submitted_at)
           VALUES ${sVals.join(', ')}
           ON CONFLICT (assignment_id, student_id) DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained;`,
          sPar
        );
      }

      if (rVals.length > 0) {
        await client.query(
          `INSERT INTO results (exam_id, student_id, marks_obtained, remarks)
           VALUES ${rVals.join(', ')}
           ON CONFLICT (exam_id, student_id) DO UPDATE SET marks_obtained = EXCLUDED.marks_obtained;`,
          rPar
        );
      }

      mCount += chunk.length;
      if (mCount % 40000 === 0 || mCount === markRows.length) {
        console.log(`   ... ${mCount} / ${markRows.length} marks processed`);
      }
    }
    console.log(`✅ Loaded student submissions and exam results.\n`);

    // -------------------------------------------------------------------------
    // 12. Fee Invoices (7,220 Rows) & Fee Payments (8,827 Rows)
    // -------------------------------------------------------------------------
    console.log('⏳ [12/14] Importing Fee Invoices & Payment Vouchers...');
    const invoiceRows = parseCSV(path.join(CSV_DIR, 'fee_invoices.csv'));
    const invChunks = chunkArray(invoiceRows, 400);

    for (const chunk of invChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const inv of chunk) {
        values.push(
          `($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`
        );
        params.push(
          inv.invoice_id,
          inv.invoice_number,
          inv.student_id,
          inv.term_id,
          inv.issue_date,
          inv.due_date,
          parseFloat(inv.total_amount) || 0,
          parseFloat(inv.scholarship_amount) || 0,
          parseFloat(inv.payable_amount) || 0,
          parseFloat(inv.amount_paid) || 0,
          parseFloat(inv.balance_amount) || 0,
          inv.status || 'paid',
          inv.currency || 'PKR'
        );
      }

      await client.query(
        `
        INSERT INTO fee_invoices (id, invoice_number, student_id, session_id, issue_date, due_date, total_amount, scholarship_amount, payable_amount, amount_paid, balance_amount, status, currency)
        VALUES ${values.join(', ')}
        ON CONFLICT (id) DO UPDATE SET
          amount_paid = EXCLUDED.amount_paid,
          balance_amount = EXCLUDED.balance_amount,
          status = EXCLUDED.status;
      `,
        params
      );
    }

    const paymentRows = parseCSV(path.join(CSV_DIR, 'payments.csv'));
    const payChunks = chunkArray(paymentRows, 400);

    for (const chunk of payChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const p of chunk) {
        values.push(`($${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        params.push(
          p.payment_id,
          p.invoice_id,
          p.receipt_number,
          p.payment_date,
          parseFloat(p.amount) || 0,
          p.payment_method || 'bank_transfer',
          p.transaction_reference
        );
      }

      await client.query(
        `
        INSERT INTO fee_payments (id, invoice_id, receipt_number, payment_date, amount, payment_method, transaction_reference)
        VALUES ${values.join(', ')}
        ON CONFLICT (id) DO UPDATE SET
          amount = EXCLUDED.amount,
          payment_method = EXCLUDED.payment_method;
      `,
        params
      );
    }
    console.log(`✅ Loaded ${invoiceRows.length} fee invoices and ${paymentRows.length} bank payment receipts.\n`);

    // -------------------------------------------------------------------------
    // 13. Institutional Announcements (21) & Grievance Tickets (360)
    // -------------------------------------------------------------------------
    console.log('⏳ [13/14] Importing Announcements & Grievance Tickets...');
    const annRows = parseCSV(path.join(CSV_DIR, 'announcements.csv'));
    for (const a of annRows) {
      const aud = ['all', 'students', 'teachers', 'department'].includes(a.audience) ? a.audience : 'all';
      await client.query(
        `
        INSERT INTO announcements (id, author_id, target_audience, target_id, title, content, priority, is_published, published_at)
        VALUES ($1, 1, $2, $3, $4, $5, 'standard', true, $6)
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          content = EXCLUDED.content;
      `,
        [a.announcement_id, aud, a.department_id || null, a.title, a.content, a.publish_at || new Date()]
      );
    }

    const ticketRows = parseCSV(path.join(CSV_DIR, 'support_tickets.csv'));
    const catMap = {
      'Course Registration': 'academic',
      'Transcript Request': 'examination',
      'Fee Installment': 'administrative',
      'Lab Facility': 'facilities',
      Examination: 'examination',
      Library: 'library',
    };

    for (const tk of ticketRows) {
      const cat = catMap[tk.category] || 'other';
      const prio = ['low', 'medium', 'high', 'urgent'].includes(tk.priority) ? tk.priority : 'medium';
      const stat = ['open', 'in_progress', 'resolved', 'closed'].includes(tk.status) ? tk.status : 'open';

      await client.query(
        `
        INSERT INTO complaints (id, student_id, department_id, category, title, description, priority, status, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO UPDATE SET
          status = EXCLUDED.status,
          title = EXCLUDED.title;
      `,
        [
          tk.ticket_id,
          tk.student_id,
          tk.department_id,
          cat,
          tk.subject,
          tk.description,
          prio,
          stat,
          tk.created_at,
          tk.updated_at,
        ]
      );
    }
    console.log(`✅ Loaded ${annRows.length} announcements and ${ticketRows.length} grievance tickets.\n`);

    // -------------------------------------------------------------------------
    // 14. Student AI Insights (1,419 Records)
    // -------------------------------------------------------------------------
    console.log('⏳ [14/14] Importing Student Explainable AI Insights (1,419 Records)...');
    const aiRows = parseCSV(path.join(CSV_DIR, 'student_ai_insights.csv'));
    const aiChunks = chunkArray(aiRows, 300);

    for (const chunk of aiChunks) {
      const values = [];
      const params = [];
      let idx = 1;

      for (const row of chunk) {
        // Map risk level: low -> low, medium -> moderate, high -> high
        const riskBand = row.risk_level === 'high' ? 'high' : row.risk_level === 'medium' ? 'moderate' : 'low';
        const isFlagged = riskBand !== 'low';

        let factors = {};
        try {
          factors = {
            reasons: JSON.parse(row.reasons || '[]'),
            actions: JSON.parse(row.recommended_actions || '[]'),
            attendance_percent: parseFloat(row.attendance_percent) || 0,
            recent_average_marks: parseFloat(row.recent_average_marks) || 0,
          };
        } catch {
          factors = { raw_reasons: row.reasons };
        }

        values.push(`($${idx++}, $${idx++}, 1, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++}, $${idx++})`);
        params.push(
          row.insight_id,
          row.student_id,
          parseFloat(row.attendance_percent) || 85.0,
          parseFloat(row.recent_average_marks) || 75.0,
          riskBand,
          JSON.stringify(factors),
          isFlagged,
          row.generated_at || new Date()
        );
      }

      await client.query(
        `
        INSERT INTO ai_risk_assessments (id, student_id, section_id, attendance_rate, assessment_average, risk_band, risk_factors, is_flagged, assessed_at)
        VALUES ${values.join(', ')}
        ON CONFLICT (id) DO UPDATE SET
          risk_band = EXCLUDED.risk_band,
          risk_factors = EXCLUDED.risk_factors,
          is_flagged = EXCLUDED.is_flagged;
      `,
        params
      );
    }
    console.log(`✅ Loaded ${aiRows.length} explainable AI student risk insights.\n`);

    // Re-enable triggers
    await client.query('ALTER TABLE enrollments ENABLE TRIGGER ALL;');
    await client.query('ALTER TABLE timetable_slots ENABLE TRIGGER ALL;');
    await client.query('ALTER TABLE attendance_records ENABLE TRIGGER ALL;');
    await client.query('ALTER TABLE attendance_sessions ENABLE TRIGGER ALL;');

    // -------------------------------------------------------------------------
    // PostgreSQL Sequences Synchronization
    // -------------------------------------------------------------------------
    console.log('⏳ Synchronizing PostgreSQL auto-increment sequences...');
    const tablesToSync = [
      'faculties',
      'departments',
      'programs',
      'academic_sessions',
      'users',
      'teachers',
      'students',
      'courses',
      'rooms',
      'sections',
      'timetable_slots',
      'enrollments',
      'student_term_results',
      'attendance_sessions',
      'attendance_records',
      'assignments',
      'exams',
      'submissions',
      'results',
      'fee_invoices',
      'fee_payments',
      'announcements',
      'complaints',
      'ai_risk_assessments',
    ];

    for (const tbl of tablesToSync) {
      try {
        await client.query(`
          SELECT setval(
            pg_get_serial_sequence('"${tbl}"', 'id'),
            COALESCE((SELECT MAX(id) FROM "${tbl}"), 1)
          );
        `);
      } catch (err) {
        // ignore if table doesn't have sequence
      }
    }
    console.log('✅ All PostgreSQL sequences aligned with latest maximum IDs.\n');

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log('================================================================');
    console.log(`🎉 FULL SYNTHETIC DATA PACK INTEGRATION COMPLETED IN ${duration}s!`);
    console.log('================================================================');
  } catch (err) {
    console.error('❌ Data integration error:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  runImport();
}

module.exports = { runImport };
