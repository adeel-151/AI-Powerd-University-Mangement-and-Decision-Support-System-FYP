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

  static async listRiskAssessments({ sectionId, riskBand, isFlagged, departmentId } = {}) {
    let sql = `
      SELECT 
        ra.id,
        ra.student_id AS "studentId",
        st.roll_number AS "rollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        ra.section_id AS "sectionId",
        sec.section_name AS "sectionName",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        c.department_id AS "departmentId",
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
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (sectionId) {
      sql += ` AND ra.section_id = $${paramIndex++}`;
      params.push(sectionId);
    }
    if (riskBand) {
      sql += ` AND ra.risk_band = $${paramIndex++}`;
      params.push(riskBand);
    }
    if (isFlagged !== undefined) {
      sql += ` AND ra.is_flagged = $${paramIndex++}`;
      params.push(isFlagged);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }

    sql += ` ORDER BY ra.attendance_rate ASC, ra.assessment_average ASC LIMIT 50`;

    const result = await query(sql, params);
    return result.rows;
  }
}

module.exports = AiRepository;
