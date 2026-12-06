const { query } = require('../../database/pool');

class UsersRepository {
  /**
   * List users with optional filtering and pagination
   */
  static async listUsers({ limit, offset, role, search, isActive }) {
    let sql = `
      SELECT 
        u.id, 
        u.email, 
        u.first_name AS "firstName", 
        u.last_name AS "lastName", 
        u.phone_number AS "phoneNumber", 
        u.avatar_url AS "avatarUrl", 
        u.department_id AS "departmentId",
        d.name AS "departmentName",
        u.is_active AS "isActive", 
        u.created_at AS "createdAt",
        COALESCE(json_agg(r.name) FILTER (WHERE r.name IS NOT NULL), '[]') AS roles
      FROM users u
      LEFT JOIN departments d ON d.id = u.department_id
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (isActive !== undefined) {
      sql += ` AND u.is_active = $${paramIndex++}`;
      params.push(isActive);
    }

    if (search) {
      sql += ` AND (u.email ILIKE $${paramIndex} OR u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    sql += ` GROUP BY u.id, d.name`;

    if (role) {
      sql += ` HAVING $${paramIndex++} = ANY(array_agg(r.name))`;
      params.push(role);
    }

    sql += ` ORDER BY u.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await query(sql, params);
    return result.rows;
  }

  /**
   * Count total users matching filters
   */
  static async countUsers({ role, search, isActive }) {
    let sql = `
      SELECT COUNT(DISTINCT u.id) AS total
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id = u.id
      LEFT JOIN roles r ON r.id = ur.role_id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (isActive !== undefined) {
      sql += ` AND u.is_active = $${paramIndex++}`;
      params.push(isActive);
    }

    if (search) {
      sql += ` AND (u.email ILIKE $${paramIndex} OR u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (role) {
      sql += ` AND r.name = $${paramIndex++}`;
      params.push(role);
    }

    const result = await query(sql, params);
    return parseInt(result.rows[0].total, 10);
  }

  /**
   * Find user by ID with roles and permissions
   */
  static async findById(id) {
    const userSql = `
      SELECT 
        u.id, 
        u.email, 
        u.first_name AS "firstName", 
        u.last_name AS "lastName", 
        u.phone_number AS "phoneNumber", 
        u.avatar_url AS "avatarUrl", 
        u.department_id AS "departmentId",
        u.is_active AS "isActive", 
        u.created_at AS "createdAt",
        COALESCE(
          (SELECT json_agg(r.name) FROM roles r JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = u.id),
          '[]'
        ) AS roles
      FROM users u
      WHERE u.id = $1
    `;
    const result = await query(userSql, [id]);
    return result.rows[0] || null;
  }

  /**
   * Find user by email
   */
  static async findByEmail(email) {
    const sql = `SELECT id, email FROM users WHERE LOWER(email) = LOWER($1)`;
    const result = await query(sql, [email]);
    return result.rows[0] || null;
  }

  /**
   * Insert user into database
   */
  static async createUser({ email, passwordHash, firstName, lastName, phoneNumber, departmentId = null }, client = null) {
    const sql = `
      INSERT INTO users (email, password_hash, first_name, last_name, phone_number, department_id)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, email, first_name AS "firstName", last_name AS "lastName", phone_number AS "phoneNumber", department_id AS "departmentId", is_active AS "isActive", created_at AS "createdAt"
    `;
    const params = [email, passwordHash, firstName, lastName, phoneNumber || null, departmentId || null];
    const result = client ? await client.query(sql, params) : await query(sql, params);
    return result.rows[0];
  }

  /**
   * Update user details
   */
  static async updateUser(id, fields) {
    const setClauses = [];
    const params = [id];
    let index = 2;

    if (fields.firstName !== undefined) {
      setClauses.push(`first_name = $${index++}`);
      params.push(fields.firstName);
    }
    if (fields.lastName !== undefined) {
      setClauses.push(`last_name = $${index++}`);
      params.push(fields.lastName);
    }
    if (fields.phoneNumber !== undefined) {
      setClauses.push(`phone_number = $${index++}`);
      params.push(fields.phoneNumber);
    }
    if (fields.avatarUrl !== undefined) {
      setClauses.push(`avatar_url = $${index++}`);
      params.push(fields.avatarUrl);
    }
    if (fields.isActive !== undefined) {
      setClauses.push(`is_active = $${index++}`);
      params.push(fields.isActive);
    }
    if (fields.departmentId !== undefined) {
      setClauses.push(`department_id = $${index++}`);
      params.push(fields.departmentId);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE users
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, email, first_name AS "firstName", last_name AS "lastName", phone_number AS "phoneNumber", avatar_url AS "avatarUrl", department_id AS "departmentId", is_active AS "isActive", updated_at AS "updatedAt"
    `;

    const result = await query(sql, params);
    return result.rows[0] || null;
  }

  /**
   * Look up role ID by name
   */
  static async findRoleIdByName(roleName, client = null) {
    const sql = `SELECT id FROM roles WHERE name = $1`;
    const result = client ? await client.query(sql, [roleName]) : await query(sql, [roleName]);
    return result.rows[0]?.id || null;
  }

  /**
   * Clear all assigned roles for a user
   */
  static async clearUserRoles(userId, client = null) {
    const sql = `DELETE FROM user_roles WHERE user_id = $1`;
    if (client) {
      await client.query(sql, [userId]);
    } else {
      await query(sql, [userId]);
    }
  }

  /**
   * Assign a role to user
   */
  static async assignRole(userId, roleId, assignedBy = null, client = null) {
    const sql = `
      INSERT INTO user_roles (user_id, role_id, assigned_by)
      VALUES ($1, $2, $3)
      ON CONFLICT DO NOTHING
    `;
    const params = [userId, roleId, assignedBy];
    if (client) {
      await client.query(sql, params);
    } else {
      await query(sql, params);
    }
  }
}

module.exports = UsersRepository;
