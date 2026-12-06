const { query } = require('../../database/pool');

class AssessmentsRepository {
  static async listAssessments({
    sectionId,
    teacherId,
    courseId,
    studentId,
    assessmentType,
    status,
    search,
    limit = 20,
    offset = 0,
  } = {}) {
    const params = [];
    let paramIndex = 1;

    let studentAttemptSelect = `'unattempted' AS "myAttemptStatus", 0.00 AS "myScoreObtained", 0.00 AS "myPercentage", NULL::bigint AS "myAttemptId", 0 AS "myViolationCount", NULL AS "myTerminationReason",`;
    if (studentId) {
      const sIdx = paramIndex++;
      params.push(studentId);
      studentAttemptSelect = `
        COALESCE(
          (SELECT att.status FROM assessment_attempts att WHERE att.assessment_id = a.id AND att.student_id = $${sIdx} ORDER BY att.id DESC LIMIT 1),
          'unattempted'
        ) AS "myAttemptStatus",
        COALESCE(
          (SELECT att.score_obtained FROM assessment_attempts att WHERE att.assessment_id = a.id AND att.student_id = $${sIdx} ORDER BY att.id DESC LIMIT 1),
          0.00
        ) AS "myScoreObtained",
        COALESCE(
          (SELECT att.percentage FROM assessment_attempts att WHERE att.assessment_id = a.id AND att.student_id = $${sIdx} ORDER BY att.id DESC LIMIT 1),
          0.00
        ) AS "myPercentage",
        (SELECT att.id FROM assessment_attempts att WHERE att.assessment_id = a.id AND att.student_id = $${sIdx} ORDER BY att.id DESC LIMIT 1) AS "myAttemptId",
        COALESCE(
          (SELECT att.violation_count FROM assessment_attempts att WHERE att.assessment_id = a.id AND att.student_id = $${sIdx} ORDER BY att.id DESC LIMIT 1),
          0
        ) AS "myViolationCount",
        (SELECT att.termination_reason FROM assessment_attempts att WHERE att.assessment_id = a.id AND att.student_id = $${sIdx} ORDER BY att.id DESC LIMIT 1) AS "myTerminationReason",
      `;
    }

    let sql = `
      SELECT 
        a.id,
        a.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        a.course_id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        a.teacher_id AS "teacherId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        a.title,
        a.description,
        a.topic,
        a.assessment_type AS "assessmentType",
        a.total_marks AS "totalMarks",
        a.duration_minutes AS "durationMinutes",
        a.start_time AS "startTime",
        a.due_date AS "dueDate",
        a.allowed_attempts AS "allowedAttempts",
        a.shuffle_questions AS "shuffleQuestions",
        a.shuffle_options AS "shuffleOptions",
        a.result_visibility AS "resultVisibility",
        a.allow_late_submissions AS "allowLateSubmissions",
        a.late_penalty_percent AS "latePenaltyPercent",
        a.language,
        a.rubric,
        a.status,
        ${studentAttemptSelect}
        (SELECT COUNT(*)::int FROM assessment_questions WHERE assessment_id = a.id) AS "questionsCount",
        (SELECT COUNT(DISTINCT student_id)::int FROM assessment_attempts WHERE assessment_id = a.id AND status IN ('submitted', 'graded')) AS "submittedAttemptsCount",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = a.section_id AND status = 'enrolled') AS "totalEnrolledCount",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt"
      FROM assessments a
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = a.course_id
      JOIN teachers t ON t.id = a.teacher_id
      JOIN users u ON u.id = t.user_id
      WHERE 1=1
    `;

    if (studentId) {
      sql += ` AND a.section_id IN (SELECT section_id FROM enrollments WHERE student_id = $1 AND status = 'enrolled')`;
    }
    if (sectionId) {
      sql += ` AND a.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (teacherId) {
      sql += ` AND a.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (courseId) {
      sql += ` AND a.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (assessmentType) {
      sql += ` AND a.assessment_type = $${paramIndex++}`;
      params.push(assessmentType);
    }
    if (status) {
      sql += ` AND a.status = $${paramIndex++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (a.title ILIKE $${paramIndex} OR a.topic ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY a.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAssessments({
    sectionId,
    teacherId,
    courseId,
    studentId,
    assessmentType,
    status,
    search,
  } = {}) {
    let sql = `
      SELECT COUNT(a.id)::int AS total
      FROM assessments a
      JOIN courses c ON c.id = a.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (studentId) {
      sql += ` AND a.section_id IN (SELECT section_id FROM enrollments WHERE student_id = $${paramIndex++} AND status = 'enrolled')`;
      params.push(studentId);
    }

    if (sectionId) {
      sql += ` AND a.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (teacherId) {
      sql += ` AND a.teacher_id = $${paramIndex++}`;
      params.push(teacherId);
    }
    if (courseId) {
      sql += ` AND a.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (assessmentType) {
      sql += ` AND a.assessment_type = $${paramIndex++}`;
      params.push(assessmentType);
    }
    if (status) {
      sql += ` AND a.status = $${paramIndex++}`;
      params.push(status);
    }
    if (search) {
      sql += ` AND (a.title ILIKE $${paramIndex} OR a.topic ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex})`;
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
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        a.course_id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.credit_hours AS "creditHours",
        a.teacher_id AS "teacherId",
        t.user_id AS "teacherUserId",
        u.first_name || ' ' || u.last_name AS "teacherName",
        u.email AS "teacherEmail",
        a.title,
        a.description,
        a.topic,
        a.assessment_type AS "assessmentType",
        a.total_marks AS "totalMarks",
        a.duration_minutes AS "durationMinutes",
        a.start_time AS "startTime",
        a.due_date AS "dueDate",
        a.allowed_attempts AS "allowedAttempts",
        a.shuffle_questions AS "shuffleQuestions",
        a.shuffle_options AS "shuffleOptions",
        a.result_visibility AS "resultVisibility",
        a.allow_late_submissions AS "allowLateSubmissions",
        a.late_penalty_percent AS "latePenaltyPercent",
        a.language,
        a.rubric,
        a.status,
        (SELECT COUNT(*)::int FROM assessment_questions WHERE assessment_id = a.id) AS "questionsCount",
        (SELECT COUNT(DISTINCT student_id)::int FROM assessment_attempts WHERE assessment_id = a.id AND status IN ('submitted', 'graded')) AS "submittedAttemptsCount",
        (SELECT COUNT(*)::int FROM enrollments WHERE section_id = a.section_id AND status = 'enrolled') AS "totalEnrolledCount",
        a.created_at AS "createdAt",
        a.updated_at AS "updatedAt"
      FROM assessments a
      JOIN sections sec ON sec.id = a.section_id
      JOIN courses c ON c.id = a.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN teachers t ON t.id = a.teacher_id
      JOIN users u ON u.id = t.user_id
      WHERE a.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async getAssessmentQuestions(assessmentId, { includeAnswers = true } = {}) {
    let selectFields = `
      aq.id,
      aq.assessment_id AS "assessmentId",
      aq.question_id AS "questionId",
      aq.question_text AS "questionText",
      aq.question_type AS "questionType",
      aq.options,
      aq.marks,
      aq.question_order AS "questionOrder",
      aq.topic,
      aq.difficulty,
      aq.bloom_level AS "bloomLevel"
    `;

    if (includeAnswers) {
      selectFields += `,
        aq.correct_answer AS "correctAnswer",
        aq.explanation
      `;
    }

    const sql = `
      SELECT ${selectFields}
      FROM assessment_questions aq
      WHERE aq.assessment_id = $1
      ORDER BY aq.question_order ASC, aq.id ASC
    `;
    const result = await query(sql, [assessmentId]);
    return result.rows;
  }

  static async createAssessment(data, client) {
    const sql = `
      INSERT INTO assessments (
        section_id, course_id, teacher_id, title, description, topic,
        assessment_type, total_marks, duration_minutes, start_time, due_date,
        allowed_attempts, shuffle_questions, shuffle_options, result_visibility,
        allow_late_submissions, late_penalty_percent, language, rubric, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING id, section_id AS "sectionId", course_id AS "courseId", teacher_id AS "teacherId",
                title, assessment_type AS "assessmentType", total_marks AS "totalMarks", status, created_at AS "createdAt"
    `;
    const params = [
      data.sectionId,
      data.courseId,
      data.teacherId,
      data.title,
      data.description || null,
      data.topic || null,
      data.assessmentType || 'quiz',
      data.totalMarks || 10.0,
      data.durationMinutes || 15,
      data.startTime || null,
      data.dueDate,
      data.allowedAttempts || 1,
      data.shuffleQuestions !== false,
      data.shuffleOptions !== false,
      data.resultVisibility || 'after_deadline',
      Boolean(data.allowLateSubmissions),
      data.latePenaltyPercent || 0.0,
      data.language || 'english',
      data.rubric ? JSON.stringify(data.rubric) : null,
      data.status || 'draft',
    ];
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0];
  }

  static async updateAssessment(id, data, client) {
    const setClauses = [];
    const params = [];
    let paramIndex = 1;

    const allowedFields = {
      title: 'title',
      description: 'description',
      topic: 'topic',
      totalMarks: 'total_marks',
      durationMinutes: 'duration_minutes',
      startTime: 'start_time',
      dueDate: 'due_date',
      allowedAttempts: 'allowed_attempts',
      shuffleQuestions: 'shuffle_questions',
      shuffleOptions: 'shuffle_options',
      resultVisibility: 'result_visibility',
      allowLateSubmissions: 'allow_late_submissions',
      latePenaltyPercent: 'late_penalty_percent',
      language: 'language',
      status: 'status',
    };

    Object.keys(allowedFields).forEach((key) => {
      if (data[key] !== undefined) {
        setClauses.push(`${allowedFields[key]} = $${paramIndex++}`);
        params.push(data[key]);
      }
    });

    if (data.rubric !== undefined) {
      setClauses.push(`rubric = $${paramIndex++}`);
      params.push(data.rubric ? JSON.stringify(data.rubric) : null);
    }

    if (setClauses.length === 0) {
      return this.findById(id);
    }

    setClauses.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const sql = `
      UPDATE assessments
      SET ${setClauses.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING id, title, status, updated_at AS "updatedAt"
    `;

    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0];
  }

  static async deleteAssessment(id, client) {
    const sql = `DELETE FROM assessments WHERE id = $1 RETURNING id`;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id]);
    return result.rows[0] || null;
  }

  static async insertAssessmentQuestions(assessmentId, questions, client) {
    if (!questions || questions.length === 0) return [];

    const executeQuery = client ? client.query.bind(client) : query;
    const inserted = [];

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const sql = `
        INSERT INTO assessment_questions (
          assessment_id, question_id, question_text, question_type,
          options, correct_answer, explanation, marks, question_order,
          topic, difficulty, bloom_level
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id, assessment_id AS "assessmentId", question_text AS "questionText",
                  correct_answer AS "correctAnswer", marks, question_order AS "questionOrder"
      `;
      const params = [
        assessmentId,
        q.questionId || null,
        q.questionText,
        q.questionType || 'mcq',
        q.options ? JSON.stringify(q.options) : null,
        q.correctAnswer,
        q.explanation || null,
        q.marks || 1.0,
        q.questionOrder || i + 1,
        q.topic || null,
        q.difficulty || 'medium',
        q.bloomLevel || 'Understand',
      ];
      const res = await executeQuery(sql, params);
      inserted.push(res.rows[0]);
    }
    return inserted;
  }

  static async deleteAssessmentQuestions(assessmentId, client) {
    const sql = `DELETE FROM assessment_questions WHERE assessment_id = $1`;
    const executeQuery = client ? client.query.bind(client) : query;
    await executeQuery(sql, [assessmentId]);
  }

  // ==========================================
  // Student Quiz Attempt Engine
  // ==========================================

  static async findAttemptByStudent(assessmentId, studentId, attemptNumber = 1) {
    const sql = `
      SELECT 
        att.id,
        att.assessment_id AS "assessmentId",
        att.student_id AS "studentId",
        att.attempt_number AS "attemptNumber",
        att.started_at AS "startedAt",
        att.submitted_at AS "submittedAt",
        att.expires_at AS "expiresAt",
        att.time_spent_seconds AS "timeSpentSeconds",
        att.score_obtained AS "scoreObtained",
        att.total_marks AS "totalMarks",
        att.percentage,
        att.correct_answers_count AS "correctAnswersCount",
        att.incorrect_answers_count AS "incorrectAnswersCount",
        att.status,
        CASE WHEN NOW() > att.expires_at THEN true ELSE false END AS "isExpired"
      FROM assessment_attempts att
      WHERE att.assessment_id = $1 AND att.student_id = $2 AND att.attempt_number = $3
    `;
    const result = await query(sql, [assessmentId, studentId, attemptNumber]);
    return result.rows[0] || null;
  }

  static async createAttempt(
    { assessmentId, studentId, attemptNumber = 1, durationMinutes = 15, totalMarks = 10, ipAddress, userAgent },
    client
  ) {
    const sql = `
      INSERT INTO assessment_attempts (
        assessment_id, student_id, attempt_number, started_at,
        expires_at, total_marks, status, ip_address, user_agent
      )
      VALUES (
        $1, $2, $3, CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP + ($4 || ' minutes')::interval + '30 seconds'::interval,
        $5, 'in_progress', $6, $7
      )
      RETURNING id, assessment_id AS "assessmentId", student_id AS "studentId",
                attempt_number AS "attemptNumber", started_at AS "startedAt",
                expires_at AS "expiresAt", total_marks AS "totalMarks", status
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      assessmentId,
      studentId,
      attemptNumber,
      durationMinutes,
      totalMarks,
      ipAddress || null,
      userAgent || null,
    ]);
    return result.rows[0];
  }

  static async upsertStudentAnswers(attemptId, studentId, answers, client) {
    if (!answers || answers.length === 0) return [];
    const executeQuery = client ? client.query.bind(client) : query;

    for (const ans of answers) {
      const sql = `
        INSERT INTO student_answers (attempt_id, assessment_question_id, student_id, selected_option, text_response)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (attempt_id, assessment_question_id)
        DO UPDATE SET 
          selected_option = EXCLUDED.selected_option,
          text_response = EXCLUDED.text_response
      `;
      await executeQuery(sql, [
        attemptId,
        ans.assessmentQuestionId,
        studentId,
        ans.selectedOption || null,
        ans.textResponse || null,
      ]);
    }
  }

  static async submitAndAutoGradeAttempt(attemptId, client) {
    const executeQuery = client ? client.query.bind(client) : query;

    // 1. Grade all student answers against assessment_questions
    const gradeSql = `
      UPDATE student_answers sa
      SET 
        is_correct = (
          TRIM(LOWER(COALESCE(sa.selected_option, ''))) = TRIM(LOWER(COALESCE(aq.correct_answer, '')))
        ),
        marks_awarded = CASE 
          WHEN TRIM(LOWER(COALESCE(sa.selected_option, ''))) = TRIM(LOWER(COALESCE(aq.correct_answer, ''))) 
          THEN aq.marks 
          ELSE 0.00 
        END
      FROM assessment_questions aq
      WHERE sa.attempt_id = $1 AND aq.id = sa.assessment_question_id AND aq.question_type = 'mcq'
    `;
    await executeQuery(gradeSql, [attemptId]);

    // 2. Aggregate scores
    const aggSql = `
      SELECT 
        COALESCE(SUM(marks_awarded), 0.00) AS "totalScore",
        COUNT(id) FILTER (WHERE is_correct = TRUE)::int AS "correctCount",
        COUNT(id) FILTER (WHERE is_correct = FALSE)::int AS "incorrectCount"
      FROM student_answers
      WHERE attempt_id = $1
    `;
    const aggRes = await executeQuery(aggSql, [attemptId]);
    const agg = aggRes.rows[0];
    const totalScore = Number(agg.totalScore || 0);
    const correctCount = Number(agg.correctCount || 0);
    const incorrectCount = Number(agg.incorrectCount || 0);

    // 3. Finalize assessment_attempts
    const updateAttemptSql = `
      UPDATE assessment_attempts
      SET 
        submitted_at = CURRENT_TIMESTAMP,
        time_spent_seconds = EXTRACT(EPOCH FROM (CURRENT_TIMESTAMP - started_at))::int,
        score_obtained = $2,
        percentage = CASE WHEN total_marks > 0 THEN ROUND(($2 / total_marks) * 100, 2) ELSE 0 END,
        correct_answers_count = $3,
        incorrect_answers_count = $4,
        status = 'submitted',
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, assessment_id AS "assessmentId", student_id AS "studentId",
                score_obtained AS "scoreObtained", total_marks AS "totalMarks",
                percentage, correct_answers_count AS "correctAnswersCount",
                incorrect_answers_count AS "incorrectAnswersCount",
                time_spent_seconds AS "timeSpentSeconds", status, submitted_at AS "submittedAt"
    `;
    const attemptRes = await executeQuery(updateAttemptSql, [attemptId, totalScore, correctCount, incorrectCount]);
    return attemptRes.rows[0];
  }

  static async getAttemptResults(attemptId, { includeExplanations = true } = {}) {
    const attemptSql = `
      SELECT 
        att.id,
        att.assessment_id AS "assessmentId",
        a.title AS "assessmentTitle",
        a.assessment_type AS "assessmentType",
        a.result_visibility AS "resultVisibility",
        a.total_marks AS "totalMarks",
        att.student_id AS "studentId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        att.started_at AS "startedAt",
        att.submitted_at AS "submittedAt",
        att.time_spent_seconds AS "timeSpentSeconds",
        att.score_obtained AS "scoreObtained",
        att.percentage,
        att.correct_answers_count AS "correctAnswersCount",
        att.incorrect_answers_count AS "incorrectAnswersCount",
        att.status
      FROM assessment_attempts att
      JOIN assessments a ON a.id = att.assessment_id
      JOIN students st ON st.id = att.student_id
      JOIN users u ON u.id = st.user_id
      WHERE att.id = $1
    `;
    const attemptRes = await query(attemptSql, [attemptId]);
    const attempt = attemptRes.rows[0];
    if (!attempt) return null;

    let selectFields = `
      sa.id AS "answerId",
      aq.id AS "assessmentQuestionId",
      aq.question_text AS "questionText",
      aq.question_type AS "questionType",
      aq.options,
      aq.marks AS "maxMarks",
      sa.selected_option AS "selectedOption",
      sa.text_response AS "textResponse",
      sa.is_correct AS "isCorrect",
      sa.marks_awarded AS "marksAwarded"
    `;

    if (includeExplanations) {
      selectFields += `,
        aq.correct_answer AS "correctAnswer",
        aq.explanation
      `;
    }

    const answersSql = `
      SELECT ${selectFields}
      FROM student_answers sa
      JOIN assessment_questions aq ON aq.id = sa.assessment_question_id
      WHERE sa.attempt_id = $1
      ORDER BY aq.question_order ASC
    `;
    const answersRes = await query(answersSql, [attemptId]);
    return {
      ...attempt,
      answers: answersRes.rows,
    };
  }

  // ==========================================
  // Submissions Overview & Manual Grading
  // ==========================================

  static async getSubmissionsOverview(assessmentId) {
    const assessment = await this.findById(assessmentId);
    if (!assessment) return null;

    const sql = `
      SELECT 
        st.id AS "studentId",
        st.roll_number AS "rollNumber",
        st.registration_no AS "registrationNo",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        att.id AS "attemptId",
        att.started_at AS "startedAt",
        att.submitted_at AS "submittedAt",
        att.score_obtained AS "scoreObtained",
        att.total_marks AS "totalMarks",
        att.percentage,
        att.status AS "attemptStatus",
        COALESCE(att.violation_count, 0) AS "violationCount",
        COALESCE(att.is_flagged, false) AS "isFlagged",
        att.termination_reason AS "terminationReason",
        CASE 
          WHEN att.id IS NULL THEN 'not_started'
          WHEN att.status = 'in_progress' AND NOW() > att.expires_at THEN 'timed_out'
          ELSE att.status
        END AS "submissionState"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN assessment_attempts att ON att.assessment_id = $1 AND att.student_id = st.id
      WHERE e.section_id = $2 AND e.status = 'enrolled'
      ORDER BY st.roll_number ASC
    `;
    const result = await query(sql, [assessmentId, assessment.sectionId]);
    const students = result.rows;

    const totalAssigned = students.length;
    const submittedCount = students.filter((s) => s.submissionState === 'submitted' || s.submissionState === 'graded').length;
    const pendingGradingCount = students.filter((s) => s.submissionState === 'submitted').length;
    const gradedCount = students.filter((s) => s.submissionState === 'graded').length;

    const scores = students
      .filter((s) => s.scoreObtained !== null && s.scoreObtained !== undefined)
      .map((s) => Number(s.scoreObtained));
    const averageScore = scores.length > 0 ? Number((scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)) : 0;

    const cleanCount = students.filter((s) => s.attemptId && Number(s.violationCount) === 0).length;
    const warningCount = students.filter((s) => s.attemptId && Number(s.violationCount) >= 1 && Number(s.violationCount) <= 3 && s.submissionState !== 'terminated').length;
    const terminatedCount = students.filter((s) => s.submissionState === 'terminated' || Number(s.violationCount) > 3).length;

    return {
      assessment,
      telemetry: {
        totalAssigned,
        submittedCount,
        pendingGradingCount,
        gradedCount,
        averageScore,
        cleanCount,
        warningCount,
        terminatedCount,
      },
      students,
    };
  }

  // ==========================================
  // Section Gradebook & Learning Analytics
  // ==========================================

  static async getSectionGradebook(sectionId) {
    // 1. Fetch section and course info
    const secSql = `
      SELECT 
        s.id,
        s.section_name AS "sectionName",
        s.session_id AS "sessionId",
        d.id AS "departmentId",
        d.name AS "departmentName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle"
      FROM sections s
      JOIN courses c ON c.id = s.course_id
      JOIN departments d ON d.id = c.department_id
      WHERE s.id = $1
    `;
    const secRes = await query(secSql, [sectionId]);
    const section = secRes.rows[0];
    if (!section) return null;

    // 2. Fetch or initialize Gradebook Weights
    const weightsSql = `SELECT * FROM gradebook_weights WHERE section_id = $1`;
    const weightsRes = await query(weightsSql, [sectionId]);
    let weights = weightsRes.rows[0];
    if (!weights) {
      weights = {
        quizzesWeight: 15.0,
        assignmentsWeight: 20.0,
        midtermWeight: 25.0,
        finalWeight: 40.0,
        passingMarksPercent: 50.0,
        isPublished: false,
      };
    } else {
      weights = {
        quizzesWeight: Number(weights.quizzes_weight),
        assignmentsWeight: Number(weights.assignments_weight),
        midtermWeight: Number(weights.midterm_weight),
        finalWeight: Number(weights.final_weight),
        passingMarksPercent: Number(weights.passing_marks_percent),
        isPublished: weights.is_published,
        publishedAt: weights.published_at,
      };
    }

    // 3. Fetch all assessments for this section
    const assessSql = `
      SELECT id, title, assessment_type AS "assessmentType", total_marks AS "totalMarks"
      FROM assessments
      WHERE section_id = $1 AND status != 'archived'
      ORDER BY assessment_type ASC, created_at ASC
    `;
    const assessRes = await query(assessSql, [sectionId]);
    const assessments = assessRes.rows;

    // 4. Fetch enrolled students
    const stuSql = `
      SELECT 
        st.id AS "studentId",
        st.roll_number AS "rollNumber",
        st.registration_no AS "registrationNo",
        u.first_name || ' ' || u.last_name AS "studentName"
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN users u ON u.id = st.user_id
      WHERE e.section_id = $1 AND e.status = 'enrolled'
      ORDER BY st.roll_number ASC
    `;
    const stuRes = await query(stuSql, [sectionId]);
    const students = stuRes.rows;

    // 5. Fetch all student attempts / scores
    const attemptsSql = `
      SELECT assessment_id AS "assessmentId", student_id AS "studentId", score_obtained AS "scoreObtained"
      FROM assessment_attempts
      WHERE assessment_id IN (SELECT id FROM assessments WHERE section_id = $1)
    `;
    const attemptsRes = await query(attemptsSql, [sectionId]);
    const scoreMap = {};
    attemptsRes.rows.forEach((att) => {
      scoreMap[`${att.assessmentId}_${att.studentId}`] = Number(att.scoreObtained);
    });

    // 6. Build Gradebook Matrix per Student
    const matrix = students.map((stu, idx) => {
      const assessmentScores = {};
      let quizScoreSum = 0, quizMaxSum = 0;
      let assignScoreSum = 0, assignMaxSum = 0;
      let midScoreSum = 0, midMaxSum = 0;
      let finalScoreSum = 0, finalMaxSum = 0;

      assessments.forEach((a) => {
        const score = scoreMap[`${a.id}_${stu.studentId}`];
        assessmentScores[a.id] = score !== undefined ? score : null;

        if (score !== undefined) {
          if (a.assessmentType === 'quiz') {
            quizScoreSum += score;
            quizMaxSum += Number(a.totalMarks);
          } else if (a.assessmentType === 'assignment') {
            assignScoreSum += score;
            assignMaxSum += Number(a.totalMarks);
          } else if (a.assessmentType === 'midterm') {
            midScoreSum += score;
            midMaxSum += Number(a.totalMarks);
          } else if (a.assessmentType === 'final') {
            finalScoreSum += score;
            finalMaxSum += Number(a.totalMarks);
          }
        }
      });

      // Compute Weighted Overall Grade
      const quizPct = quizMaxSum > 0 ? (quizScoreSum / quizMaxSum) * weights.quizzesWeight : 0;
      const assignPct = assignMaxSum > 0 ? (assignScoreSum / assignMaxSum) * weights.assignmentsWeight : 0;
      const midPct = midMaxSum > 0 ? (midScoreSum / midMaxSum) * weights.midtermWeight : 0;
      const finalPct = finalMaxSum > 0 ? (finalScoreSum / finalMaxSum) * weights.finalWeight : 0;
      const overallWeightedScore = Number((quizPct + assignPct + midPct + finalPct).toFixed(1));

      // HEC Grading Scale
      let gradeLetter = 'F';
      let gradePoints = 0.0;
      if (overallWeightedScore >= 90) { gradeLetter = 'A+'; gradePoints = 4.0; }
      else if (overallWeightedScore >= 85) { gradeLetter = 'A'; gradePoints = 4.0; }
      else if (overallWeightedScore >= 80) { gradeLetter = 'A-'; gradePoints = 3.67; }
      else if (overallWeightedScore >= 75) { gradeLetter = 'B+'; gradePoints = 3.33; }
      else if (overallWeightedScore >= 70) { gradeLetter = 'B'; gradePoints = 3.0; }
      else if (overallWeightedScore >= 65) { gradeLetter = 'B-'; gradePoints = 2.67; }
      else if (overallWeightedScore >= 60) { gradeLetter = 'C+'; gradePoints = 2.33; }
      else if (overallWeightedScore >= 55) { gradeLetter = 'C'; gradePoints = 2.0; }
      else if (overallWeightedScore >= 50) { gradeLetter = 'D'; gradePoints = 1.0; }
      else { gradeLetter = 'F'; gradePoints = 0.0; }

      return {
        sNo: idx + 1,
        studentId: stu.studentId,
        rollNumber: stu.rollNumber,
        registrationNo: stu.registrationNo,
        studentName: stu.studentName,
        scores: assessmentScores,
        overallWeightedScore,
        gradeLetter,
        gradePoints,
        isPassing: overallWeightedScore >= weights.passingMarksPercent,
      };
    });

    // 7. AI Learning Gap & Struggle Topics Analysis
    const analyticsSql = `
      SELECT 
        aq.topic,
        COUNT(sa.id)::int AS "totalAttempts",
        COUNT(sa.id) FILTER (WHERE sa.is_correct = TRUE)::int AS "correctAttempts",
        ROUND(
          (COUNT(sa.id) FILTER (WHERE sa.is_correct = TRUE)::numeric / NULLIF(COUNT(sa.id), 0)) * 100, 
          1
        ) AS "topicAccuracyPct"
      FROM assessment_questions aq
      JOIN student_answers sa ON sa.assessment_question_id = aq.id
      WHERE aq.assessment_id IN (SELECT id FROM assessments WHERE section_id = $1)
      GROUP BY aq.topic
      HAVING COUNT(sa.id) > 0
      ORDER BY "topicAccuracyPct" ASC
    `;
    const analyticsRes = await query(analyticsSql, [sectionId]);
    const struggleTopics = analyticsRes.rows;

    return {
      section,
      weights,
      assessments,
      totalStudents: students.length,
      gradebookMatrix: matrix,
      aiAnalytics: {
        struggleTopics,
        recommendedAction:
          struggleTopics.length > 0 && Number(struggleTopics[0].topicAccuracyPct) < 60
            ? `Recommended: Conduct revision tutorial on "${struggleTopics[0].topic}" (${struggleTopics[0].topicAccuracyPct}% accuracy).`
            : 'Cohort demonstrating strong mastery across all tested syllabus objectives.',
      },
    };
  }

  static async upsertGradebookWeights(sectionId, weights) {
    const sql = `
      INSERT INTO gradebook_weights (
        section_id, quizzes_weight, assignments_weight, midterm_weight, final_weight, passing_marks_percent, is_published, published_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, CASE WHEN $7 = TRUE THEN CURRENT_TIMESTAMP ELSE NULL END)
      ON CONFLICT (section_id)
      DO UPDATE SET
        quizzes_weight = EXCLUDED.quizzes_weight,
        assignments_weight = EXCLUDED.assignments_weight,
        midterm_weight = EXCLUDED.midterm_weight,
        final_weight = EXCLUDED.final_weight,
        passing_marks_percent = EXCLUDED.passing_marks_percent,
        is_published = EXCLUDED.is_published,
        published_at = CASE WHEN EXCLUDED.is_published = TRUE THEN CURRENT_TIMESTAMP ELSE gradebook_weights.published_at END,
        updated_at = CURRENT_TIMESTAMP
      RETURNING *
    `;
    const params = [
      sectionId,
      weights.quizzesWeight,
      weights.assignmentsWeight,
      weights.midtermWeight,
      weights.finalWeight,
      weights.passingMarksPercent || 50.0,
      Boolean(weights.isPublished),
    ];
    const result = await query(sql, params);
    return result.rows[0];
  }

  // ==========================================
  // Real-Time Anti-Cheat & Proctoring Engine
  // ==========================================

  static async recordAttemptViolation(attemptId, studentId, { violationType, details }) {
    // 1. Fetch current attempt status and violation count
    const attemptRes = await query(
      `SELECT id, assessment_id AS "assessmentId", student_id AS "studentId", status, 
              violation_count AS "violationCount", is_flagged AS "isFlagged"
       FROM assessment_attempts 
       WHERE id = $1`,
      [attemptId]
    );

    if (attemptRes.rows.length === 0) {
      const { NotFoundError } = require('../../errors/app-error');
      throw new NotFoundError('Assessment attempt not found.');
    }

    const attempt = attemptRes.rows[0];

    // Verify student ownership
    if (String(attempt.studentId) !== String(studentId)) {
      const { AuthorizationError } = require('../../errors/app-error');
      throw new AuthorizationError('You are not authorized to log security events for this attempt.');
    }

    // If attempt is already terminated or submitted, return terminated
    if (attempt.status === 'terminated') {
      return {
        terminated: true,
        violationCount: Number(attempt.violationCount),
        violationNumber: Number(attempt.violationCount),
        strikesRemaining: 0,
        reason: 'Attempt has already been terminated due to security violations.',
      };
    }

    if (attempt.status === 'submitted' || attempt.status === 'graded') {
      return {
        terminated: false,
        violationCount: Number(attempt.violationCount),
        violationNumber: Number(attempt.violationCount),
        strikesRemaining: 0,
        reason: 'Attempt is already submitted.',
      };
    }

    const newViolationCount = Number(attempt.violationCount || 0) + 1;
    // Exceeded 3 strikes (4th violation terminates session)
    const shouldTerminate = newViolationCount > 3;

    // 2. Insert violation record
    await query(
      `INSERT INTO assessment_violations (
         attempt_id, assessment_id, student_id, violation_type, violation_number, details, occurred_at
       ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
      [attemptId, attempt.assessmentId, studentId, violationType, newViolationCount, details || 'Security policy anomaly detected']
    );

    // 3. Update attempt telemetry
    const incidentObj = {
      type: violationType,
      violationNumber: newViolationCount,
      details: details || 'Security policy anomaly detected',
      timestamp: new Date().toISOString(),
    };

    if (shouldTerminate) {
      await query(
        `UPDATE assessment_attempts
         SET violation_count = $1,
             is_flagged = true,
             status = 'terminated',
             submitted_at = CURRENT_TIMESTAMP,
             termination_reason = 'Disqualified: Exceeded allowable security violation limit (3 strikes).',
             proctoring_log = COALESCE(proctoring_log, '[]'::jsonb) || $2::jsonb,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [newViolationCount, JSON.stringify([incidentObj]), attemptId]
      );

      return {
        terminated: true,
        violationCount: newViolationCount,
        violationNumber: newViolationCount,
        strikesRemaining: 0,
        reason: 'Disqualified: You have exceeded the allowable security violation limit (3 strikes). Your assessment has been terminated and locked.',
      };
    } else {
      await query(
        `UPDATE assessment_attempts
         SET violation_count = $1,
             is_flagged = (CASE WHEN $1 >= 2 THEN true ELSE is_flagged END),
             proctoring_log = COALESCE(proctoring_log, '[]'::jsonb) || $2::jsonb,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [newViolationCount, JSON.stringify([incidentObj]), attemptId]
      );

      return {
        terminated: false,
        violationCount: newViolationCount,
        violationNumber: newViolationCount,
        strikesRemaining: Math.max(0, 3 - newViolationCount),
      };
    }
  }

  static async getAssessmentAntiCheatRecords(assessmentId) {
    const assessment = await this.findById(assessmentId);
    if (!assessment) return null;

    const sql = `
      SELECT 
        att.id AS "attemptId",
        att.assessment_id AS "assessmentId",
        st.id AS "studentId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        att.status AS "attemptStatus",
        COALESCE(att.violation_count, 0) AS "violationCount",
        COALESCE(att.is_flagged, false) AS "isFlagged",
        att.termination_reason AS "terminationReason",
        att.score_obtained AS "scoreObtained",
        att.total_marks AS "totalMarks",
        att.percentage,
        att.started_at AS "startedAt",
        att.submitted_at AS "submittedAt",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', v.id,
                'violationType', v.violation_type,
                'violationNumber', v.violation_number,
                'details', v.details,
                'occurredAt', v.occurred_at
              ) ORDER BY v.occurred_at ASC
            )
            FROM assessment_violations v
            WHERE v.attempt_id = att.id
          ),
          '[]'::json
        ) AS violations
      FROM assessment_attempts att
      JOIN students st ON st.id = att.student_id
      JOIN users u ON u.id = st.user_id
      WHERE att.assessment_id = $1
      ORDER BY att.violation_count DESC, att.is_flagged DESC, st.roll_number ASC
    `;
    const res = await query(sql, [assessmentId]);
    const records = res.rows;

    const totalAttempts = records.length;
    const cleanCount = records.filter((r) => Number(r.violationCount) === 0).length;
    const warningCount = records.filter((r) => Number(r.violationCount) >= 1 && Number(r.violationCount) <= 3 && r.attemptStatus !== 'terminated').length;
    const terminatedCount = records.filter((r) => r.attemptStatus === 'terminated' || Number(r.violationCount) > 3).length;

    return {
      assessment,
      telemetry: {
        totalAttempts,
        cleanCount,
        warningCount,
        terminatedCount,
      },
      records,
    };
  }

  static async getAttemptViolations(attemptId) {
    const sql = `
      SELECT 
        v.id,
        v.attempt_id AS "attemptId",
        v.assessment_id AS "assessmentId",
        v.student_id AS "studentId",
        v.violation_type AS "violationType",
        v.violation_number AS "violationNumber",
        v.details,
        v.occurred_at AS "occurredAt"
      FROM assessment_violations v
      WHERE v.attempt_id = $1
      ORDER BY v.occurred_at ASC
    `;
    const res = await query(sql, [attemptId]);
    return res.rows;
  }

  static async overrideAttemptAntiCheat(attemptId, { status, pardonViolations, reason }) {
    if (pardonViolations) {
      const sql = `
        UPDATE assessment_attempts
        SET violation_count = 0,
            is_flagged = false,
            status = $1,
            termination_reason = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING *
      `;
      const res = await query(sql, [status || 'submitted', attemptId]);
      return res.rows[0];
    } else {
      const sql = `
        UPDATE assessment_attempts
        SET status = $1,
            termination_reason = $2,
            is_flagged = CASE WHEN $1 = 'terminated' THEN true ELSE is_flagged END,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING *
      `;
      const res = await query(sql, [status, reason || null, attemptId]);
      return res.rows[0];
    }
  }

  static async upsertAssignmentSubmission({
    assessment,
    studentId,
    submissionText,
    attachmentUrl,
    ipAddress,
    userAgent,
  }) {
    const { withTransaction } = require('../../database/pool');
    const { ValidationError } = require('../../errors/app-error');

    return withTransaction(async (client) => {
      const existingQRes = await client.query(
        `SELECT id
         FROM assessment_questions
         WHERE assessment_id = $1
         ORDER BY question_order ASC, id ASC
         LIMIT 1`,
        [assessment.id]
      );

      let questionId = existingQRes.rows[0]?.id;
      if (!questionId) {
        const createdQRes = await client.query(
          `INSERT INTO assessment_questions (
             assessment_id, question_text, question_type, correct_answer, marks, question_order
           )
           VALUES ($1, $2, 'essay', 'Instructor Rubric Evaluation', $3, 1)
           RETURNING id`,
          [assessment.id, assessment.title || 'Assignment Submission', Number(assessment.totalMarks) || 10.0]
        );
        questionId = createdQRes.rows[0].id;
      }

      const existingAttemptRes = await client.query(
        `SELECT id, status, attempt_number AS "attemptNumber"
         FROM assessment_attempts
         WHERE assessment_id = $1 AND student_id = $2
         ORDER BY attempt_number DESC
         LIMIT 1`,
        [assessment.id, studentId]
      );

      let attemptRow;
      if (existingAttemptRes.rows.length > 0) {
        const existing = existingAttemptRes.rows[0];
        if (existing.status === 'graded') {
          throw new ValidationError('This assignment has already been graded and cannot be resubmitted.');
        }
        const updateAttemptRes = await client.query(
          `UPDATE assessment_attempts
           SET status = 'submitted',
               submitted_at = CURRENT_TIMESTAMP,
               ip_address = COALESCE($1, ip_address),
               user_agent = COALESCE($2, user_agent),
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $3
           RETURNING id, assessment_id AS "assessmentId", student_id AS "studentId",
                     status, submitted_at AS "submittedAt", total_marks AS "totalMarks"`,
          [ipAddress || null, userAgent || null, existing.id]
        );
        attemptRow = updateAttemptRes.rows[0];
      } else {
        const insertAttemptRes = await client.query(
          `INSERT INTO assessment_attempts (
             assessment_id, student_id, attempt_number, started_at, submitted_at,
             expires_at, total_marks, status, ip_address, user_agent
           )
           VALUES ($1, $2, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, $3, $4, 'submitted', $5, $6)
           RETURNING id, assessment_id AS "assessmentId", student_id AS "studentId",
                     status, submitted_at AS "submittedAt", total_marks AS "totalMarks"`,
          [
            assessment.id,
            studentId,
            assessment.dueDate,
            Number(assessment.totalMarks) || 10.0,
            ipAddress || null,
            userAgent || null,
          ]
        );
        attemptRow = insertAttemptRes.rows[0];
      }

      const trimmedText = (submissionText || '').trim();
      const trimmedUrl = (attachmentUrl || '').trim();
      const combinedResponse = [trimmedText, trimmedUrl ? `Attachment: ${trimmedUrl}` : '']
        .filter(Boolean)
        .join('\n\n');

      await client.query(
        `INSERT INTO student_answers (
           attempt_id, assessment_question_id, student_id, selected_option, text_response
         )
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (attempt_id, assessment_question_id)
         DO UPDATE SET
           selected_option = EXCLUDED.selected_option,
           text_response = EXCLUDED.text_response`,
        [attemptRow.id, questionId, studentId, trimmedUrl || null, combinedResponse]
      );

      return attemptRow;
    });
  }
}

module.exports = AssessmentsRepository;
