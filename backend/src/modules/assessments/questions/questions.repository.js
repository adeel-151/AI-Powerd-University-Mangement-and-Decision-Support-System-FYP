const { query } = require('../../../database/pool');

class QuestionsRepository {
  static async listAll({
    limit,
    offset,
    courseId,
    bloomTaxonomyLevel,
    difficulty,
    questionType,
    approvalStatus,
    isAiGenerated,
    search,
  } = {}) {
    let sql = `
      SELECT 
        q.id,
        q.course_id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        d.id AS "departmentId",
        d.name AS "departmentName",
        q.creator_id AS "creatorId",
        u.first_name || ' ' || u.last_name AS "creatorName",
        q.question_text AS "questionText",
        q.question_type AS "questionType",
        q.bloom_taxonomy_level AS "bloomTaxonomyLevel",
        q.difficulty,
        q.options,
        q.correct_answer AS "correctAnswer",
        q.explanation,
        q.is_ai_generated AS "isAiGenerated",
        q.approval_status AS "approvalStatus",
        q.created_at AS "createdAt",
        q.updated_at AS "updatedAt"
      FROM questions q
      JOIN courses c ON c.id = q.course_id
      JOIN departments d ON d.id = c.department_id
      LEFT JOIN teachers t ON t.id = q.creator_id
      LEFT JOIN users u ON u.id = t.user_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (courseId) {
      sql += ` AND q.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (bloomTaxonomyLevel) {
      sql += ` AND q.bloom_taxonomy_level = $${paramIndex++}`;
      params.push(bloomTaxonomyLevel);
    }
    if (difficulty) {
      sql += ` AND q.difficulty = $${paramIndex++}`;
      params.push(difficulty);
    }
    if (questionType) {
      sql += ` AND q.question_type = $${paramIndex++}`;
      params.push(questionType);
    }
    if (approvalStatus) {
      sql += ` AND q.approval_status = $${paramIndex++}`;
      params.push(approvalStatus);
    }
    if (isAiGenerated !== undefined) {
      sql += ` AND q.is_ai_generated = $${paramIndex++}`;
      params.push(isAiGenerated);
    }
    if (search) {
      sql += ` AND (q.question_text ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` ORDER BY q.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  static async countAll({
    courseId,
    bloomTaxonomyLevel,
    difficulty,
    questionType,
    approvalStatus,
    isAiGenerated,
    search,
  } = {}) {
    let sql = `
      SELECT COUNT(q.id)::int AS total
      FROM questions q
      JOIN courses c ON c.id = q.course_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (courseId) {
      sql += ` AND q.course_id = $${paramIndex++}`;
      params.push(courseId);
    }
    if (bloomTaxonomyLevel) {
      sql += ` AND q.bloom_taxonomy_level = $${paramIndex++}`;
      params.push(bloomTaxonomyLevel);
    }
    if (difficulty) {
      sql += ` AND q.difficulty = $${paramIndex++}`;
      params.push(difficulty);
    }
    if (questionType) {
      sql += ` AND q.question_type = $${paramIndex++}`;
      params.push(questionType);
    }
    if (approvalStatus) {
      sql += ` AND q.approval_status = $${paramIndex++}`;
      params.push(approvalStatus);
    }
    if (isAiGenerated !== undefined) {
      sql += ` AND q.is_ai_generated = $${paramIndex++}`;
      params.push(isAiGenerated);
    }
    if (search) {
      sql += ` AND (q.question_text ILIKE $${paramIndex} OR c.course_code ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(sql, params);
    return result.rows[0].total;
  }

  static async findById(id) {
    const sql = `
      SELECT 
        q.id,
        q.course_id AS "courseId",
        c.course_code AS "courseCode",
        c.title AS "courseTitle",
        d.id AS "departmentId",
        d.name AS "departmentName",
        q.creator_id AS "creatorId",
        t.user_id AS "creatorUserId",
        u.first_name || ' ' || u.last_name AS "creatorName",
        q.question_text AS "questionText",
        q.question_type AS "questionType",
        q.bloom_taxonomy_level AS "bloomTaxonomyLevel",
        q.difficulty,
        q.options,
        q.correct_answer AS "correctAnswer",
        q.explanation,
        q.is_ai_generated AS "isAiGenerated",
        q.approval_status AS "approvalStatus",
        q.created_at AS "createdAt",
        q.updated_at AS "updatedAt"
      FROM questions q
      JOIN courses c ON c.id = q.course_id
      JOIN departments d ON d.id = c.department_id
      LEFT JOIN teachers t ON t.id = q.creator_id
      LEFT JOIN users u ON u.id = t.user_id
      WHERE q.id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  static async create(
    {
      courseId,
      creatorId,
      questionText,
      questionType,
      bloomTaxonomyLevel,
      difficulty,
      options,
      correctAnswer,
      explanation,
      isAiGenerated,
      approvalStatus,
    },
    client
  ) {
    const sql = `
      INSERT INTO questions (
        course_id, creator_id, question_text, question_type, bloom_taxonomy_level,
        difficulty, options, correct_answer, explanation, is_ai_generated, approval_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, course_id AS "courseId", creator_id AS "creatorId", question_text AS "questionText",
                question_type AS "questionType", bloom_taxonomy_level AS "bloomTaxonomyLevel",
                difficulty, options, correct_answer AS "correctAnswer", explanation,
                is_ai_generated AS "isAiGenerated", approval_status AS "approvalStatus", created_at AS "createdAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [
      courseId,
      creatorId || null,
      questionText,
      questionType || 'mcq',
      bloomTaxonomyLevel || 'Remember',
      difficulty || 'medium',
      options ? JSON.stringify(options) : null,
      correctAnswer || null,
      explanation || null,
      isAiGenerated || false,
      approvalStatus || 'approved',
    ]);
    return result.rows[0];
  }

  static async update(id, fields, client) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.questionText !== undefined) {
      setClauses.push(`question_text = $${index++}`);
      params.push(fields.questionText);
    }
    if (fields.questionType !== undefined) {
      setClauses.push(`question_type = $${index++}`);
      params.push(fields.questionType);
    }
    if (fields.bloomTaxonomyLevel !== undefined) {
      setClauses.push(`bloom_taxonomy_level = $${index++}`);
      params.push(fields.bloomTaxonomyLevel);
    }
    if (fields.difficulty !== undefined) {
      setClauses.push(`difficulty = $${index++}`);
      params.push(fields.difficulty);
    }
    if (fields.options !== undefined) {
      setClauses.push(`options = $${index++}`);
      params.push(fields.options ? JSON.stringify(fields.options) : null);
    }
    if (fields.correctAnswer !== undefined) {
      setClauses.push(`correct_answer = $${index++}`);
      params.push(fields.correctAnswer);
    }
    if (fields.explanation !== undefined) {
      setClauses.push(`explanation = $${index++}`);
      params.push(fields.explanation);
    }
    if (fields.approvalStatus !== undefined) {
      setClauses.push(`approval_status = $${index++}`);
      params.push(fields.approvalStatus);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE questions
      SET ${setClauses.join(', ')}
      WHERE id = $1
      RETURNING id, course_id AS "courseId", creator_id AS "creatorId", question_text AS "questionText",
                question_type AS "questionType", bloom_taxonomy_level AS "bloomTaxonomyLevel",
                difficulty, options, correct_answer AS "correctAnswer", explanation,
                is_ai_generated AS "isAiGenerated", approval_status AS "approvalStatus", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, params);
    return result.rows[0] || null;
  }

  static async updateApprovalStatus(id, approvalStatus, client) {
    const sql = `
      UPDATE questions
      SET approval_status = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, approval_status AS "approvalStatus", updated_at AS "updatedAt"
    `;
    const executeQuery = client ? client.query.bind(client) : query;
    const result = await executeQuery(sql, [id, approvalStatus]);
    return result.rows[0] || null;
  }

  static async delete(id) {
    const sql = `DELETE FROM questions WHERE id = $1 RETURNING id`;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }
}

module.exports = QuestionsRepository;
