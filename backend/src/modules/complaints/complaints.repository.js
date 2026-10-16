const { query } = require('../../database/pool');

class ComplaintsRepository {
  static async listAll({
    limit,
    offset,
    status,
    category,
    priority,
    departmentId,
    studentId,
    assignedTo,
    search,
  } = {}) {
    let sql = `
      SELECT 
        c.id,
        c.student_id AS "studentId",
        st.roll_number AS "studentRollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        c.department_id AS "departmentId",
        d.name AS "departmentName",
        c.category,
        c.title,
        c.description,
        c.priority,
        c.status,
        c.assigned_to AS "assignedTo",
        au.first_name || ' ' || au.last_name AS "assignedToName",
        c.resolution_notes AS "resolutionNotes",
        c.ai_predicted_category AS "aiPredictedCategory",
        c.ai_urgency_score AS "aiUrgencyScore",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt"
      FROM complaints c
      JOIN students st ON st.id = c.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN departments d ON d.id = c.department_id
      LEFT JOIN users au ON au.id = c.assigned_to
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (status) {
      sql += ` AND c.status = $${paramIndex++}`;
      params.push(status);
    }
    if (category) {
      sql += ` AND c.category = $${paramIndex++}`;
      params.push(category);
    }
    if (priority) {
      sql += ` AND c.priority = $${paramIndex++}`;
      params.push(priority);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (studentId) {
      sql += ` AND c.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (assignedTo) {
      sql += ` AND c.assigned_to = $${paramIndex++}`;
      params.push(assignedTo);
    }
    if (search) {
      sql += ` AND (c.title ILIKE $${paramIndex} OR c.description ILIKE $${paramIndex} OR st.roll_number ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY 
      CASE c.priority
        WHEN 'urgent' THEN 1
        WHEN 'high' THEN 2
        WHEN 'medium' THEN 3
        WHEN 'low' THEN 4
      END,
      c.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}
    `;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({
    status,
    category,
    priority,
    departmentId,
    studentId,
    assignedTo,
    search,
  } = {}) {
    let sql = `
      SELECT COUNT(c.id)::int AS total
      FROM complaints c
      JOIN students st ON st.id = c.student_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (status) {
      sql += ` AND c.status = $${paramIndex++}`;
      params.push(status);
    }
    if (category) {
      sql += ` AND c.category = $${paramIndex++}`;
      params.push(category);
    }
    if (priority) {
      sql += ` AND c.priority = $${paramIndex++}`;
      params.push(priority);
    }
    if (departmentId) {
      sql += ` AND c.department_id = $${paramIndex++}`;
      params.push(departmentId);
    }
    if (studentId) {
      sql += ` AND c.student_id = $${paramIndex++}`;
      params.push(studentId);
    }
    if (assignedTo) {
      sql += ` AND c.assigned_to = $${paramIndex++}`;
      params.push(assignedTo);
    }
    if (search) {
      sql += ` AND (c.title ILIKE $${paramIndex} OR c.description ILIKE $${paramIndex} OR st.roll_number ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        c.id,
        c.student_id AS "studentId",
        st.user_id AS "studentUserId",
        st.roll_number AS "studentRollNumber",
        u.first_name || ' ' || u.last_name AS "studentName",
        u.email AS "studentEmail",
        c.department_id AS "departmentId",
        d.name AS "departmentName",
        c.category,
        c.title,
        c.description,
        c.priority,
        c.status,
        c.assigned_to AS "assignedTo",
        au.first_name || ' ' || au.last_name AS "assignedToName",
        c.resolution_notes AS "resolutionNotes",
        c.ai_predicted_category AS "aiPredictedCategory",
        c.ai_urgency_score AS "aiUrgencyScore",
        c.created_at AS "createdAt",
        c.updated_at AS "updatedAt"
      FROM complaints c
      JOIN students st ON st.id = c.student_id
      JOIN users u ON u.id = st.user_id
      LEFT JOIN departments d ON d.id = c.department_id
      LEFT JOIN users au ON au.id = c.assigned_to
      WHERE c.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async getStatusHistory(complaintId) {
    const sql = `
      SELECT 
        h.id,
        h.complaint_id AS "complaintId",
        h.changed_by AS "changedBy",
        u.first_name || ' ' || u.last_name AS "changedByName",
        h.old_status AS "oldStatus",
        h.new_status AS "newStatus",
        h.comment,
        h.created_at AS "createdAt"
      FROM complaint_status_history h
      LEFT JOIN users u ON u.id = h.changed_by
      WHERE h.complaint_id = $1
      ORDER BY h.created_at ASC
    `;
    const result = await query(sql, [complaintId]);
    return result.rows;
  }

  static async create(
    { studentId, departmentId, category, title, description, priority, aiPredictedCategory, aiUrgencyScore },
    client
  ) {
    const sql = `
      INSERT INTO complaints (
        student_id, department_id, category, title, description, priority, ai_predicted_category, ai_urgency_score
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, student_id AS "studentId", department_id AS "departmentId", category,
                title, description, priority, status, created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      studentId,
      departmentId || null,
      category,
      title,
      description,
      priority || 'medium',
      aiPredictedCategory || null,
      aiUrgencyScore || null,
    ]);
    return result.rows[0];
  }

  static async updateStatus(id, { status, assignedTo, resolutionNotes }, client) {
    const setClauses = ['status = $2'];
    const params = [id, status];
    let index = 3;

    if (assignedTo !== undefined) {
      setClauses.push(`assigned_to = $${index++}`);
      params.push(assignedTo);
    }
    if (resolutionNotes !== undefined) {
      setClauses.push(`resolution_notes = $${index++}`);
      params.push(resolutionNotes);
    }

    const sql = `
      UPDATE complaints
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, student_id AS "studentId", category, title, priority, status,
                assigned_to AS "assignedTo", resolution_notes AS "resolutionNotes", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async getSummaryStats() {
    const sql = `
      SELECT 
        COUNT(*)::int AS "totalComplaints",
        COUNT(*) FILTER (WHERE status IN ('open', 'assigned', 'in_progress'))::int AS "activeComplaints",
        COUNT(*) FILTER (WHERE status = 'resolved')::int AS "resolvedComplaints",
        COUNT(*) FILTER (WHERE status = 'rejected')::int AS "rejectedComplaints",
        COUNT(*) FILTER (WHERE priority = 'urgent' AND status NOT IN ('resolved', 'closed'))::int AS "urgentActive",
        COALESCE(
          json_object_agg(status, status_counts.count),
          '{}'
        ) AS "statusBreakdown"
      FROM complaints c
      LEFT JOIN (
        SELECT status, COUNT(*)::int as count
        FROM complaints
        GROUP BY status
      ) status_counts ON status_counts.status = c.status
    `;
    const result = await query(sql);
    return result.rows[0] || null;
  }
}

module.exports = ComplaintsRepository;
