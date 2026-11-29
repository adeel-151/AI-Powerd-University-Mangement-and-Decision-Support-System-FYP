const { query } = require('../../database/pool');

class AiRepository {
  static async listConversations(userId) {
    const sql = `
      SELECT 
        c.id,
        c.user_id AS "userId",
        c.title,
        c.model_name AS "modelName",
        COUNT(m.id)::int AS "messageCount",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt"
      FROM ai_conversations c
      LEFT JOIN ai_messages m ON m.conversation_id = c.id
      WHERE c.user_id = $1
      GROUP BY c.id
      ORDER BY c.updated_at DESC
    `;
    const result = await query(sql, [userId]);
    return result.rows;
  }

  static async findConversationById(id, userId) {
    const sql = `
      SELECT id, user_id AS "userId", title, model_name AS "modelName", created_at AS "createdAt", updated_at AS "updatedAt"
      FROM ai_conversations
      WHERE id = $1 AND user_id = $2
    `;
    const result = await query(sql, [id, userId]);
    return result.rows[0] || null;
  }

  static async createConversation({ userId, title, modelName }, client) {
    const sql = `
      INSERT INTO ai_conversations (user_id, title, model_name)
      VALUES ($1, $2, $3)
      RETURNING id, user_id AS "userId", title, model_name AS "modelName", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [userId, title || 'New Conversation', modelName || 'gpt-4o-mini']);
    return result.rows[0];
  }

  static async updateConversationTitle(id, title) {
    const sql = `
      UPDATE ai_conversations
      SET title = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, title, updated_at AS "updatedAt"
    `;
    const result = await query(sql, [id, title]);
    return result.rows[0] || null;
  }

  static async deleteConversation(id, userId) {
    const sql = `DELETE FROM ai_conversations WHERE id = $1 AND user_id = $2 RETURNING id`;
    const result = await query(sql, [id, userId]);
    return result.rows[0] || null;
  }

  static async listMessages(conversationId) {
    const sql = `
      SELECT 
        id,
        conversation_id AS "conversationId",
        sender_role AS "senderRole",
        content,
        sources,
        latency_ms AS "latencyMs",
        feedback_rating AS "feedbackRating",
        created_at AS "createdAt"
      FROM ai_messages
      WHERE conversation_id = $1
      ORDER BY created_at ASC
    `;
    const result = await query(sql, [conversationId]);
    return result.rows;
  }

  static async addMessage({ conversationId, senderRole, content, sources, latencyMs }, client) {
    const sql = `
      INSERT INTO ai_messages (conversation_id, sender_role, content, sources, latency_ms)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, conversation_id AS "conversationId", sender_role AS "senderRole",
                content, sources, latency_ms AS "latencyMs", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      conversationId,
      senderRole,
      content,
      sources ? JSON.stringify(sources) : null,
      latencyMs || null,
    ]);
    return result.rows[0];
  }

  static async listRiskAssessments({ sectionId, riskBand, isFlagged, departmentId, sessionId, searchQuery, limit = 50, offset = 0 } = {}) {
    let sql = `
      SELECT 
        ra.id,
        ra.student_id AS "studentId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        st.cgpa AS "currentCgpa",
        ra.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        d.id AS "departmentId",
        d.code AS "departmentCode",
        d.name AS "departmentName",
        ses.id AS "sessionId",
        ses.name AS "sessionName",
        ra.attendance_rate AS "attendanceRate",
        ra.assessment_average AS "assessmentAverage",
        ra.risk_band AS "riskBand",
        ra.risk_factors AS "riskFactors",
        ra.is_flagged AS "isFlagged",
        ra.assessed_at AS "assessedAt"
      FROM ai_risk_assessments ra
      JOIN students st ON st.id = ra.student_id
      JOIN users u ON u.id = st.user_id
      JOIN sections sec ON sec.id = ra.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      JOIN academic_sessions ses ON ses.id = sec.session_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND ra.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (riskBand && riskBand !== 'all') {
      sql += ` AND ra.risk_band = $${paramIndex++}`;
      params.push(riskBand);
    }
    if (isFlagged !== undefined && isFlagged !== '') {
      sql += ` AND ra.is_flagged = $${paramIndex++}`;
      params.push(isFlagged === true || isFlagged === 'true');
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (searchQuery) {
      sql += ` AND (
        st.roll_number ILIKE $${paramIndex} OR
        u.first_name ILIKE $${paramIndex} OR
        u.last_name ILIKE $${paramIndex} OR
        c.course_code ILIKE $${paramIndex} OR
        c.title ILIKE $${paramIndex}
      )`;
      params.push(`%${searchQuery}%`);
      paramIndex++;
    }

    sql += ` ORDER BY 
      CASE ra.risk_band 
        WHEN 'high' THEN 1 
        WHEN 'moderate' THEN 2 
        WHEN 'low' THEN 3 
        ELSE 4 
      END ASC,
      ra.attendance_rate ASC,
      ra.assessment_average ASC
      LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countRiskAssessments({ sectionId, riskBand, isFlagged, departmentId, sessionId, searchQuery } = {}) {
    let sql = `
      SELECT COUNT(*)::int AS total
      FROM ai_risk_assessments ra
      JOIN students st ON st.id = ra.student_id
      JOIN users u ON u.id = st.user_id
      JOIN sections sec ON sec.id = ra.section_id
      JOIN courses c ON c.id = sec.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND ra.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (riskBand && riskBand !== 'all') {
      sql += ` AND ra.risk_band = $${paramIndex++}`;
      params.push(riskBand);
    }
    if (isFlagged !== undefined && isFlagged !== '') {
      sql += ` AND ra.is_flagged = $${paramIndex++}`;
      params.push(isFlagged === true || isFlagged === 'true');
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (searchQuery) {
      sql += ` AND (
        st.roll_number ILIKE $${paramIndex} OR
        u.first_name ILIKE $${paramIndex} OR
        u.last_name ILIKE $${paramIndex} OR
        c.course_code ILIKE $${paramIndex} OR
        c.title ILIKE $${paramIndex}
      )`;
      params.push(`%${searchQuery}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async getRiskTelemetrySummary({ departmentId, sessionId } = {}) {
    let sql = `
      SELECT 
        COUNT(*)::int AS "totalMonitored",
        COUNT(CASE WHEN ra.risk_band = 'high' THEN 1 END)::int AS "highRiskCount",
        COUNT(CASE WHEN ra.risk_band = 'moderate' THEN 1 END)::int AS "moderateRiskCount",
        COUNT(CASE WHEN ra.risk_band = 'low' THEN 1 END)::int AS "lowRiskCount",
        COUNT(CASE WHEN ra.is_flagged = true THEN 1 END)::int AS "flaggedCount",
        COALESCE(ROUND(AVG(ra.attendance_rate), 1), 0.0)::float AS "avgAttendanceRate",
        COALESCE(ROUND(AVG(ra.assessment_average), 1), 0.0)::float AS "avgAssessmentAverage",
        COALESCE(ROUND(AVG(st.cgpa), 2), 0.00)::float AS "avgCgpa"
      FROM ai_risk_assessments ra
      JOIN students st ON st.id = ra.student_id
      JOIN sections sec ON sec.id = ra.section_id
      JOIN courses c ON c.id = sec.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }

    const result = await query(sql, params);
    return result.rows[0];
  }

  static async findRiskAssessmentById(id) {
    const sql = `
      SELECT 
        ra.id,
        ra.student_id AS "studentId",
        st.user_id AS "userId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        st.cgpa AS "currentCgpa",
        ra.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        d.id AS "departmentId",
        d.code AS "departmentCode",
        d.name AS "departmentName",
        ra.attendance_rate AS "attendanceRate",
        ra.assessment_average AS "assessmentAverage",
        ra.risk_band AS "riskBand",
        ra.risk_factors AS "riskFactors",
        ra.is_flagged AS "isFlagged",
        ra.assessed_at AS "assessedAt"
      FROM ai_risk_assessments ra
      JOIN students st ON st.id = ra.student_id
      JOIN users u ON u.id = st.user_id
      JOIN sections sec ON sec.id = ra.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      WHERE ra.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async updateRiskAssessmentFlag(id, isFlagged, notes, client) {
    const sql = `
      UPDATE ai_risk_assessments
      SET is_flagged = $2,
          risk_factors = jsonb_set(
            COALESCE(risk_factors, '{}'::jsonb),
            '{counseling_notes}',
            $3::jsonb,
            true
          )
      WHERE id = $1
      RETURNING id, student_id AS "studentId", is_flagged AS "isFlagged", risk_factors AS "riskFactors"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      id,
      isFlagged,
      JSON.stringify(notes || 'Flagged for Dean / Academic Counselor intervention.'),
    ]);
    return result.rows[0] || null;
  }

  static async recordWarningSent(id, client) {
    const sql = `
      UPDATE ai_risk_assessments
      SET risk_factors = jsonb_set(
            COALESCE(risk_factors, '{}'::jsonb),
            '{warning_sent_at}',
            to_jsonb(CURRENT_TIMESTAMP),
            true
          )
      WHERE id = $1
      RETURNING id, risk_factors AS "riskFactors"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id]);
    return result.rows[0] || null;
  }

  static async getEnrollmentsForRiskCalculation({ departmentId, sessionId, sectionId, limit = 200 } = {}) {
    let sql = `
      SELECT 
        e.student_id AS "studentId",
        st.user_id AS "userId",
        st.roll_number AS "rollNumber",
        st.cgpa AS "currentCgpa",
        e.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        d.id AS "departmentId",
        d.code AS "departmentCode",
        
        -- 1. Real Attendance Aggregation from attendance_sessions & attendance_records
        COALESCE(att_stats.total_sessions, 0)::int AS "totalAttendanceSessions",
        COALESCE(att_stats.attended_sessions, 0)::int AS "attendedSessions",
        COALESCE(att_stats.attendance_rate, 85.00)::numeric AS "computedAttendanceRate",
        
        -- 2. Real Continuous Assessment Marks Aggregation
        COALESCE(marks_stats.avg_assessment_pct, 75.00)::numeric AS "computedAssessmentAverage",
        
        -- 3. Failed course backlog count
        COALESCE(backlog_stats.failed_count, 0)::int AS "failedCoursesCount"
        
      FROM enrollments e
      JOIN students st ON st.id = e.student_id
      JOIN sections sec ON sec.id = e.section_id
      JOIN courses c ON c.id = sec.course_id
      JOIN departments d ON d.id = c.department_id
      
      -- Left join attendance calculation
      LEFT JOIN (
        SELECT 
          ar.student_id,
          ases.section_id,
          COUNT(*)::int AS total_sessions,
          COUNT(CASE WHEN ar.status IN ('present', 'late') THEN 1 END)::int AS attended_sessions,
          ROUND(
            (COUNT(CASE WHEN ar.status IN ('present', 'late') THEN 1 END)::numeric / NULLIF(COUNT(*), 0)) * 100,
            2
          ) AS attendance_rate
        FROM attendance_records ar
        JOIN attendance_sessions ases ON ases.id = ar.session_id
        GROUP BY ar.student_id, ases.section_id
      ) att_stats ON att_stats.student_id = e.student_id AND att_stats.section_id = e.section_id
      
      -- Left join assignment submissions & exam results average
      LEFT JOIN (
        SELECT 
          sub.student_id,
          a.section_id,
          ROUND(AVG((sub.marks_obtained / NULLIF(a.max_marks, 0)) * 100), 2) AS avg_assessment_pct
        FROM submissions sub
        JOIN assignments a ON a.id = sub.assignment_id
        WHERE sub.marks_obtained IS NOT NULL
        GROUP BY sub.student_id, a.section_id
      ) marks_stats ON marks_stats.student_id = e.student_id AND marks_stats.section_id = e.section_id
      
      -- Left join failed courses backlog
      LEFT JOIN (
        SELECT 
          enr.student_id,
          COUNT(*)::int AS failed_count
        FROM enrollments enr
        WHERE enr.status = 'completed' AND enr.grade IN ('F', 'W')
        GROUP BY enr.student_id
      ) backlog_stats ON backlog_stats.student_id = e.student_id
      
      WHERE e.status = 'enrolled'
    `;

    const params = [];
    let paramIndex = 1;

    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (sessionId) {
      sql += ` AND sec.session_id = $${paramIndex++}`;
      params.push(sessionId);
    }
    if (sectionId) {
      sql += ` AND e.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }

    sql += ` ORDER BY e.id ASC LIMIT $${paramIndex++}`;
    params.push(limit);

    const result = await query(sql, params);
    return result.rows;
  }

  static async upsertRiskAssessment({ studentId, sectionId, attendanceRate, assessmentAverage, riskBand, riskFactors, isFlagged }, client) {
    const sql = `
      INSERT INTO ai_risk_assessments (
        student_id,
        section_id,
        attendance_rate,
        assessment_average,
        risk_band,
        risk_factors,
        is_flagged,
        assessed_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
      ON CONFLICT (student_id, section_id) DO UPDATE SET
        attendance_rate = EXCLUDED.attendance_rate,
        assessment_average = EXCLUDED.assessment_average,
        risk_band = EXCLUDED.risk_band,
        risk_factors = EXCLUDED.risk_factors,
        is_flagged = ai_risk_assessments.is_flagged OR EXCLUDED.is_flagged,
        assessed_at = CURRENT_TIMESTAMP
      RETURNING id, student_id AS "studentId", section_id AS "sectionId",
                attendance_rate AS "attendanceRate", assessment_average AS "assessmentAverage",
                risk_band AS "riskBand", risk_factors AS "riskFactors", is_flagged AS "isFlagged",
                assessed_at AS "assessedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      studentId,
      sectionId,
      attendanceRate,
      assessmentAverage,
      riskBand,
      JSON.stringify(riskFactors || {}),
      Boolean(isFlagged),
    ]);
    return result.rows[0];
  }

  static async findMessageById(messageId) {
    const sql = `
      SELECT m.id, m.conversation_id AS "conversationId", m.sender_role AS "senderRole",
             m.feedback_rating AS "feedbackRating", c.user_id AS "ownerUserId"
      FROM ai_messages m
      JOIN ai_conversations c ON c.id = m.conversation_id
      WHERE m.id = $1
    `;
    const res = await query(sql, [messageId]);
    return res.rows[0] || null;
  }

  static async updateMessageFeedback(messageId, feedbackRating) {
    const sql = `
      UPDATE ai_messages
      SET feedback_rating = $2
      WHERE id = $1
      RETURNING id, conversation_id AS "conversationId", feedback_rating AS "feedbackRating"
    `;
    const res = await query(sql, [messageId, feedbackRating]);
    return res.rows[0] || null;
  }

  static async logUsage({
    userId = null,
    feature,
    provider = 'deterministic',
    modelName = null,
    latencyMs = 0,
    estimatedTokens = 0,
    estimatedCostUsd = 0,
    usedFallback = false,
    success = true,
    decisionStatus = null,
  }) {
    const sql = `
      INSERT INTO ai_usage_logs (
        user_id, feature, provider, model_name, latency_ms,
        estimated_tokens, estimated_cost_usd, used_fallback, success, decision_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, created_at AS "createdAt"
    `;
    const res = await query(sql, [
      userId,
      feature,
      provider,
      modelName,
      Math.max(0, Math.round(Number(latencyMs) || 0)),
      Math.max(0, Math.round(Number(estimatedTokens) || 0)),
      Number(estimatedCostUsd) || 0,
      Boolean(usedFallback),
      Boolean(success),
      decisionStatus,
    ]);
    return res.rows[0];
  }

  static async getGovernanceMetrics() {
    const [summaryRes, byFeatureRes, feedbackRes, recentRes] = await Promise.all([
      query(`
        SELECT
          COUNT(*)::int AS "totalCalls",
          COUNT(*) FILTER (WHERE used_fallback = TRUE)::int AS "fallbackCalls",
          COUNT(*) FILTER (WHERE success = FALSE)::int AS "failedCalls",
          COALESCE(ROUND(AVG(latency_ms)::numeric, 1), 0)::float AS "avgLatencyMs",
          COALESCE(SUM(estimated_tokens), 0)::int AS "totalTokens",
          COALESCE(ROUND(SUM(estimated_cost_usd)::numeric, 6), 0)::float AS "totalCostUsd"
        FROM ai_usage_logs
      `),
      query(`
        SELECT
          feature,
          COUNT(*)::int AS calls,
          COUNT(*) FILTER (WHERE used_fallback = TRUE)::int AS fallbacks,
          COALESCE(ROUND(AVG(latency_ms)::numeric, 1), 0)::float AS "avgLatencyMs",
          COALESCE(SUM(estimated_tokens), 0)::int AS tokens
        FROM ai_usage_logs
        GROUP BY feature
        ORDER BY calls DESC
      `),
      query(`
        SELECT
          COUNT(*) FILTER (WHERE feedback_rating = 1)::int AS positive,
          COUNT(*) FILTER (WHERE feedback_rating = -1)::int AS negative,
          COUNT(*) FILTER (WHERE feedback_rating IS NOT NULL)::int AS total
        FROM ai_messages
      `),
      query(`
        SELECT
          l.id, l.feature, l.provider, l.model_name AS "modelName",
          l.latency_ms AS "latencyMs", l.estimated_tokens AS "estimatedTokens",
          l.estimated_cost_usd AS "estimatedCostUsd", l.used_fallback AS "usedFallback",
          l.success, l.decision_status AS "decisionStatus", l.created_at AS "createdAt"
        FROM ai_usage_logs l
        ORDER BY l.created_at DESC
        LIMIT 25
      `),
    ]);

    const summary = summaryRes.rows[0] || {};
    const totalCalls = Number(summary.totalCalls || 0);
    const fallbackCalls = Number(summary.fallbackCalls || 0);
    return {
      summary: {
        ...summary,
        fallbackRatePct: totalCalls > 0 ? Number(((fallbackCalls / totalCalls) * 100).toFixed(1)) : 0,
      },
      byFeature: byFeatureRes.rows,
      feedback: feedbackRes.rows[0] || { positive: 0, negative: 0, total: 0 },
      recentLogs: recentRes.rows,
    };
  }
}

module.exports = AiRepository;

