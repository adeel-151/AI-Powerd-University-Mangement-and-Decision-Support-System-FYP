const { query } = require('../../database/pool');

class AuthRepository {
  /**
   * Find user by unique email
   * @param {string} email
   * @returns {Promise<Object|null>}
   */
  static async findByEmail(email) {
    const sql = `
      SELECT id, email, password_hash, first_name, last_name, phone_number, avatar_url, is_active, created_at
      FROM users
      WHERE LOWER(email) = LOWER($1)
    `;
    const result = await query(sql, [email]);
    return result.rows[0] || null;
  }

  /**
   * Find user by primary key ID
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  static async findById(id) {
    const sql = `
      SELECT id, email, first_name, last_name, phone_number, avatar_url, is_active, created_at
      FROM users
      WHERE id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  /**
   * Get roles assigned to a user
   * @param {number} userId
   * @returns {Promise<string[]>}
   */
  static async getUserRoles(userId) {
    const sql = `
      SELECT r.name
      FROM roles r
      JOIN user_roles ur ON ur.role_id = r.id
      WHERE ur.user_id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows.map((row) => row.name);
  }

  /**
   * Get fine-grained permissions for a user
   * @param {number} userId
   * @returns {Promise<string[]>}
   */
  static async getUserPermissions(userId) {
    const sql = `
      SELECT DISTINCT p.code
      FROM permissions p
      JOIN role_permissions rp ON rp.permission_id = p.id
      JOIN user_roles ur ON ur.role_id = rp.role_id
      WHERE ur.user_id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows.map((row) => row.code);
  }

  /**
   * Update user password hash
   * @param {number} userId
   * @param {string} passwordHash
   */
  static async updatePassword(userId, passwordHash) {
    const sql = `
      UPDATE users
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `;
    await query(sql, [passwordHash, userId]);
  }
}

module.exports = AuthRepository;
