const { query } = require('../../database/pool');

class AuthRepository {
  /**
   * Find user by unique email
   * @param {string} email
   * @returns {Promise<Object|null>}
   */
  static async findByEmail(email) {
    const sql = `
      SELECT u.id, u.email, u.password_hash, u.first_name, u.last_name, u.phone_number, u.avatar_url, u.is_active, u.created_at,
             u.department_id, d.name AS department_name, d.code AS department_code
      FROM users u
      LEFT JOIN departments d ON d.id = u.department_id
      WHERE LOWER(u.email) = LOWER($1)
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
      SELECT u.id, u.email, u.first_name, u.last_name, u.phone_number, u.avatar_url, u.is_active, u.created_at,
             u.department_id, d.name AS department_name, d.code AS department_code
      FROM users u
      LEFT JOIN departments d ON d.id = u.department_id
      WHERE u.id = $1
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

  static async getUserTwoFactorEnabled(userId) {
    try {
      const sql = `SELECT two_factor_enabled AS "twoFactorEnabled" FROM user_settings WHERE user_id = $1`;
      const result = await query(sql, [userId]);
      return Boolean(result.rows[0]?.twoFactorEnabled);
    } catch {
      return false;
    }
  }

  static async createSession({ userId, tokenHash, ipAddress, userAgent, deviceLabel, expiresAt }) {
    const sql = `
      INSERT INTO user_sessions (user_id, token_hash, ip_address, user_agent, device_label, expires_at)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, user_id AS "userId", device_label AS "device", ip_address AS "ipAddress", created_at AS "createdAt"
    `;
    const result = await query(sql, [userId, tokenHash, ipAddress || null, userAgent || null, deviceLabel || 'Web Browser', expiresAt]);
    return result.rows[0];
  }

  static async findSessionByTokenHash(tokenHash) {
    const sql = `
      SELECT id, user_id AS "userId", is_revoked AS "isRevoked", expires_at AS "expiresAt"
      FROM user_sessions
      WHERE token_hash = $1
    `;
    const result = await query(sql, [tokenHash]);
    return result.rows[0] || null;
  }

  static async revokeSessionByTokenHash(tokenHash) {
    const sql = `
      UPDATE user_sessions
      SET is_revoked = TRUE, revoked_at = CURRENT_TIMESTAMP
      WHERE token_hash = $1 AND is_revoked = FALSE
      RETURNING id
    `;
    const result = await query(sql, [tokenHash]);
    return result.rows[0] || null;
  }

  static async revokeAllSessionsForUser(userId, exceptTokenHash = null) {
    let sql = `
      UPDATE user_sessions
      SET is_revoked = TRUE, revoked_at = CURRENT_TIMESTAMP
      WHERE user_id = $1 AND is_revoked = FALSE
    `;
    const params = [userId];
    if (exceptTokenHash) {
      sql += ` AND token_hash <> $2`;
      params.push(exceptTokenHash);
    }
    const result = await query(sql, params);
    return result.rowCount || 0;
  }

  static async listActiveSessionsForUser(userId, limit = 10) {
    const sql = `
      SELECT
        id,
        ip_address AS "ipAddress",
        device_label AS "device",
        user_agent AS "userAgent",
        last_active_at AS "lastActive",
        created_at AS "createdAt"
      FROM user_sessions
      WHERE user_id = $1 AND is_revoked = FALSE AND expires_at > CURRENT_TIMESTAMP
      ORDER BY last_active_at DESC
      LIMIT $2
    `;
    const result = await query(sql, [userId, limit]);
    return result.rows;
  }

  static async createPasswordResetToken({ userId, tokenHash, expiresAt }) {
    const sql = `
      INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
      VALUES ($1, $2, $3)
      RETURNING id, expires_at AS "expiresAt"
    `;
    const result = await query(sql, [userId, tokenHash, expiresAt]);
    return result.rows[0];
  }

  static async findValidPasswordResetToken(tokenHash) {
    const sql = `
      SELECT id, user_id AS "userId", expires_at AS "expiresAt", used_at AS "usedAt"
      FROM password_reset_tokens
      WHERE token_hash = $1 AND used_at IS NULL AND expires_at > CURRENT_TIMESTAMP
    `;
    const result = await query(sql, [tokenHash]);
    return result.rows[0] || null;
  }

  static async markPasswordResetTokenUsed(id) {
    await query(`UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = $1`, [id]);
  }

  static async createTwoFactorChallenge({ userId, challengeToken, codeHash, expiresAt }) {
    const sql = `
      INSERT INTO two_factor_challenges (user_id, challenge_token, code_hash, expires_at)
      VALUES ($1, $2, $3, $4)
      RETURNING id, expires_at AS "expiresAt"
    `;
    const result = await query(sql, [userId, challengeToken, codeHash, expiresAt]);
    return result.rows[0];
  }

  static async findValidTwoFactorChallenge(challengeToken) {
    const sql = `
      SELECT id, user_id AS "userId", code_hash AS "codeHash", expires_at AS "expiresAt"
      FROM two_factor_challenges
      WHERE challenge_token = $1 AND consumed_at IS NULL AND expires_at > CURRENT_TIMESTAMP
    `;
    const result = await query(sql, [challengeToken]);
    return result.rows[0] || null;
  }

  static async markTwoFactorChallengeConsumed(id) {
    await query(`UPDATE two_factor_challenges SET consumed_at = CURRENT_TIMESTAMP WHERE id = $1`, [id]);
  }
}

module.exports = AuthRepository;
