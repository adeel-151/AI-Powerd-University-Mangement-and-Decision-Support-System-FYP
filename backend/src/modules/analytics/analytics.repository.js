const { query } = require('../../database/pool');

class AnalyticsRepository {
  static async getInstitutionalOverview() {
    const sql = `
      SELECT 
        (SELECT COUNT(*)::int FROM students WHERE status = 'active') AS "activeStudentsCount",
        (SELECT COUNT(*)::int FROM teachers WHERE status = 'active') AS "activeFacultyCount",
        (SELECT COUNT(*)::int FROM programs) AS "totalProgramsCount",
        (SELECT COUNT(*)::int FROM courses) AS "totalCoursesCount",
        (SELECT COUNT(*)::int FROM sections WHERE status = 'open') AS "activeSectionsCount",
        (SELECT ROUND(COALESCE(AVG(cgpa), 0), 2) FROM students WHERE status = 'active') AS "averageInstitutionalCgpa",
        (SELECT COUNT(*)::int FROM complaints WHERE status IN ('open', 'assigned', 'in_progress')) AS "openGrievancesCount"
    `;
    const result = await query(sql);
    return result.rows[0];
  }

  static async getAttendanceRiskCohort(limit = 50, teacherId = null, departmentId = null) {
    let sql = `
      SELECT 
        st.id AS "studentId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        p.code AS "programCode",
        d.name AS "departmentName",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        sec.section_name AS "sectionName",
        COUNT(att.id)::int AS "totalSessions",
        COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::int AS "attendedSessions",
        ROUND(
          (COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::numeric / 
           NULLIF(COUNT(att.id), 0)) * 100, 
          2
        ) AS "attendancePercentage"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      JOIN programs p ON p.id = st.program_id
      JOIN departments d ON d.id = p.department_id
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = sec.course_id
      CROSS JOIN (
        SELECT id, section_id FROM attendance_sessions
      ) att
      LEFT JOIN attendance_records rec ON rec.session_id = att.id AND rec.student_id = st.id
      WHERE att.section_id = sec.id AND e.status = 'enrolled'
    `;
    const params = [limit];
    let paramIndex = 2;

    if (teacherId) {
      sql += ` AND sec.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (departmentId) {
      sql += ` AND d.id = $${paramIndex++}`;
      params.push(departmentId);
    }

    sql += `
      GROUP BY st.id, u.id, p.id, d.id, c.id, sec.id
      HAVING 
        COUNT(att.id) > 2 AND 
        ROUND((COUNT(rec.id) FILTER (WHERE rec.status IN ('present', 'late', 'excused'))::numeric / NULLIF(COUNT(att.id), 0)) * 100, 2) < 75.0
      ORDER BY "attendancePercentage" ASC
      LIMIT $1
    `;
    const result = await query(sql, params);
    return result.rows;
  }

  static async getGpaDistribution(departmentId = null) {
    const params = [];
    let sql = `
      SELECT 
        COUNT(*) FILTER (WHERE st.cgpa >= 3.50)::int AS "firstClassDistinction",
        COUNT(*) FILTER (WHERE st.cgpa >= 3.00 AND st.cgpa < 3.50)::int AS "upperSecondClass",
        COUNT(*) FILTER (WHERE st.cgpa >= 2.50 AND st.cgpa < 3.00)::int AS "lowerSecondClass",
        COUNT(*) FILTER (WHERE st.cgpa >= 2.00 AND st.cgpa < 2.50)::int AS "passClass",
        COUNT(*) FILTER (WHERE st.cgpa < 2.00)::int AS "academicWarningProbation",
        COUNT(*)::int AS "totalGradedStudents"
      FROM students st
    `;
    if (departmentId) {
      sql += ` JOIN programs p ON p.id = st.program_id WHERE st.status = 'active' AND p.department_id = $1`;
      params.push(departmentId);
    } else {
      sql += ` WHERE st.status = 'active'`;
    }
    const result = await query(sql, params);
    return result.rows[0];
  }

  static async getDepartmentPerformance() {
    const sql = `
      SELECT 
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        COUNT(DISTINCT t.id)::int AS "facultyCount",
        COUNT(DISTINCT st.id)::int AS "studentCount",
        COUNT(DISTINCT c.id)::int AS "coursesOffered",
        ROUND(COALESCE(AVG(st.cgpa), 0), 2) AS "averageCgpa"
      FROM departments d
      LEFT JOIN teachers t ON t.department_id = d.id AND t.status = 'active'
      LEFT JOIN programs p ON p.department_id = d.id
      LEFT JOIN students st ON st.program_id = p.id AND st.status = 'active'
      LEFT JOIN courses c ON c.department_id = d.id
      GROUP BY d.id
      ORDER BY d.name ASC
    `;
    const result = await query(sql);
    return result.rows;
  }
}

module.exports = AnalyticsRepository;
