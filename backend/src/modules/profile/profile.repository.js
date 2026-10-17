const { query } = require('../../database/pool');

class ProfileRepository {
  /**
   * Fetch core user identity with roles and permissions
   */
  static async getUserBase(userId) {
    const sql = `
      SELECT 
        u.id, 
        u.email, 
        u.first_name AS "firstName", 
        u.last_name AS "lastName", 
        u.phone_number AS "phoneNumber", 
        u.avatar_url AS "avatarUrl", 
        u.is_active AS "isActive", 
        u.created_at AS "createdAt",
        u.updated_at AS "updatedAt",
        COALESCE(
          (SELECT json_agg(r.name) FROM roles r JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = u.id),
          '[]'
        ) AS roles,
        COALESCE(
          (SELECT json_agg(DISTINCT p.code) 
           FROM permissions p 
           JOIN role_permissions rp ON rp.permission_id = p.id 
           JOIN user_roles ur ON ur.role_id = rp.role_id 
           WHERE ur.user_id = u.id),
          '[]'
        ) AS permissions
      FROM users u
      WHERE u.id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Fetch student academic record
   */
  static async getStudentData(userId) {
    const sql = `
      SELECT 
        s.id,
        s.user_id AS "userId",
        s.roll_number AS "rollNumber",
        s.registration_no AS "registrationNo",
        s.program_id AS "programId",
        p.name AS "programName",
        p.code AS "programCode",
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        s.current_semester AS "currentSemester",
        s.cgpa,
        s.admission_date AS "admissionDate",
        s.status,
        s.created_at AS "createdAt"
      FROM students s
      JOIN programs p ON p.id = s.program_id
      JOIN departments d ON d.id = p.department_id
      WHERE s.user_id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Fetch teacher professional record
   */
  static async getTeacherData(userId) {
    const sql = `
      SELECT 
        t.id,
        t.user_id AS "userId",
        t.employee_id AS "employeeId",
        t.department_id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        t.designation,
        t.qualification,
        t.specialization,
        t.joining_date AS "joiningDate",
        t.status,
        t.created_at AS "createdAt"
      FROM teachers t
      JOIN departments d ON d.id = t.department_id
      WHERE t.user_id = $1
    `;
    const result = await query(sql, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Fetch department admin record (department managed)
   */
  static async getDepartmentAdminData(userId) {
    const sql = `
      SELECT 
        d.id AS "departmentId",
        d.name AS "departmentName",
        d.code AS "departmentCode",
        f.name AS "facultyName",
        f.code AS "facultyCode"
      FROM departments d
      JOIN faculties f ON f.id = d.faculty_id
      WHERE d.head_teacher_id IN (SELECT id FROM teachers WHERE user_id = $1)
         OR EXISTS (
           SELECT 1 FROM user_roles ur 
           JOIN roles r ON r.id = ur.role_id 
           WHERE ur.user_id = $1 AND r.name = 'department_admin'
         )
      LIMIT 1
    `;
    const result = await query(sql, [userId]);
    return result.rows[0] || null;
  }

  /**
   * Fetch user settings & preferences
   */
  static async getUserSettings(userId) {
    const sql = `
      SELECT 
        two_factor_enabled AS "twoFactorEnabled",
        notification_preferences AS "notificationPreferences",
        theme,
        language,
        extra_profile AS "extraProfile",
        updated_at AS "updatedAt"
      FROM user_settings
      WHERE user_id = $1
    `;
    const result = await query(sql, [userId]);
    return (
      result.rows[0] || {
        twoFactorEnabled: false,
        notificationPreferences: {
          email: true,
          inApp: true,
          academicAlerts: true,
          securityAlerts: true,
        },
        theme: 'dark',
        language: 'en',
        extraProfile: {},
      }
    );
  }

  /**
   * Upsert user settings & extra profile
   */
  static async upsertUserSettings(userId, { twoFactorEnabled, notificationPreferences, theme, language, extraProfile }) {
    const sql = `
      INSERT INTO user_settings (user_id, two_factor_enabled, notification_preferences, theme, language, extra_profile, updated_at)
      VALUES (
        $1,
        COALESCE($2, FALSE),
        COALESCE($3, '{"email": true, "inApp": true, "academicAlerts": true, "securityAlerts": true}'::jsonb),
        COALESCE($4, 'dark'),
        COALESCE($5, 'en'),
        COALESCE($6, '{}'::jsonb),
        CURRENT_TIMESTAMP
      )
      ON CONFLICT (user_id) DO UPDATE SET
        two_factor_enabled = COALESCE($2, user_settings.two_factor_enabled),
        notification_preferences = COALESCE($3, user_settings.notification_preferences),
        theme = COALESCE($4, user_settings.theme),
        language = COALESCE($5, user_settings.language),
        extra_profile = user_settings.extra_profile || COALESCE($6, '{}'::jsonb),
        updated_at = CURRENT_TIMESTAMP
      RETURNING 
        two_factor_enabled AS "twoFactorEnabled",
        notification_preferences AS "notificationPreferences",
        theme,
        language,
        extra_profile AS "extraProfile"
    `;
    const result = await query(sql, [
      userId,
      twoFactorEnabled !== undefined ? twoFactorEnabled : null,
      notificationPreferences ? JSON.stringify(notificationPreferences) : null,
      theme || null,
      language || null,
      extraProfile ? JSON.stringify(extraProfile) : null,
    ]);
    return result.rows[0];
  }

  /**
   * Update base user record
   */
  static async updateUserBase(userId, { firstName, lastName, phoneNumber, avatarUrl }) {
    const setClauses = [];
    const params = [userId];
    let index = 2;

    if (firstName !== undefined) {
      setClauses.push(`first_name = $${index++}`);
      params.push(firstName);
    }
    if (lastName !== undefined) {
      setClauses.push(`last_name = $${index++}`);
      params.push(lastName);
    }
    if (phoneNumber !== undefined) {
      setClauses.push(`phone_number = $${index++}`);
      params.push(phoneNumber);
    }
    if (avatarUrl !== undefined) {
      setClauses.push(`avatar_url = $${index++}`);
      params.push(avatarUrl);
    }

    if (setClauses.length === 0) return null;

    const sql = `
      UPDATE users
      SET ${setClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, email, first_name AS "firstName", last_name AS "lastName", phone_number AS "phoneNumber", avatar_url AS "avatarUrl"
    `;
    const result = await query(sql, params);
    return result.rows[0];
  }

  /**
   * Update teacher specialization if teacher edits it
   */
  static async updateTeacherSpecialization(userId, specialization) {
    if (!specialization) return;
    const sql = `UPDATE teachers SET specialization = $2, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1`;
    await query(sql, [userId, specialization]);
  }

  /**
   * Retrieve login history from audit logs
   */
  static async getLoginHistory(userId, limit = 8) {
    const sql = `
      SELECT 
        id,
        action,
        ip_address AS "ipAddress",
        user_agent AS "userAgent",
        created_at AS "createdAt"
      FROM audit_logs
      WHERE actor_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await query(sql, [userId, limit]);
    return result.rows;
  }

  /**
   * Create an official record change request
   */
  static async createChangeRequest({ userId, requestType, fieldName, currentValue, requestedValue, reason, documentUrl }) {
    const sql = `
      INSERT INTO profile_change_requests (user_id, request_type, field_name, current_value, requested_value, reason, document_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING 
        id, 
        user_id AS "userId", 
        request_type AS "requestType", 
        field_name AS "fieldName", 
        current_value AS "currentValue", 
        requested_value AS "requestedValue", 
        reason, 
        document_url AS "documentUrl", 
        status, 
        created_at AS "createdAt"
    `;
    const result = await query(sql, [
      userId,
      requestType,
      fieldName,
      currentValue || null,
      requestedValue,
      reason,
      documentUrl || null,
    ]);
    return result.rows[0];
  }

  /**
   * List change requests
   */
  static async listChangeRequests({ userId = null, status = null } = {}) {
    let sql = `
      SELECT 
        pcr.id,
        pcr.user_id AS "userId",
        u.first_name || ' ' || u.last_name AS "userName",
        u.email AS "userEmail",
        COALESCE((SELECT r.name FROM roles r JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = u.id LIMIT 1), 'student') AS "userRole",
        pcr.request_type AS "requestType",
        pcr.field_name AS "fieldName",
        pcr.current_value AS "currentValue",
        pcr.requested_value AS "requestedValue",
        pcr.reason,
        pcr.document_url AS "documentUrl",
        pcr.status,
        pcr.review_comments AS "reviewComments",
        pcr.reviewed_at AS "reviewedAt",
        pcr.created_at AS "createdAt"
      FROM profile_change_requests pcr
      JOIN users u ON u.id = pcr.user_id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;

    if (userId) {
      sql += ` AND pcr.user_id = $${idx++}`;
      params.push(userId);
    }
    if (status) {
      sql += ` AND pcr.status = $${idx++}`;
      params.push(status);
    }

    sql += ` ORDER BY pcr.created_at DESC LIMIT 50`;
    const result = await query(sql, params);
    return result.rows;
  }

  /**
   * Find change request by ID
   */
  static async findChangeRequestById(id) {
    const sql = `
      SELECT 
        id,
        user_id AS "userId",
        request_type AS "requestType",
        field_name AS "fieldName",
        current_value AS "currentValue",
        requested_value AS "requestedValue",
        reason,
        status
      FROM profile_change_requests
      WHERE id = $1
    `;
    const result = await query(sql, [id]);
    return result.rows[0] || null;
  }

  /**
   * Review change request (Approve or Reject)
   */
  static async reviewChangeRequest(id, { status, reviewedBy, reviewComments }) {
    const sql = `
      UPDATE profile_change_requests
      SET 
        status = $2,
        reviewed_by = $3,
        review_comments = $4,
        reviewed_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, user_id AS "userId", request_type AS "requestType", field_name AS "fieldName", requested_value AS "requestedValue", status, review_comments AS "reviewComments", reviewed_at AS "reviewedAt"
    `;
    const result = await query(sql, [id, status, reviewedBy, reviewComments || null]);
    return result.rows[0] || null;
  }
}

module.exports = ProfileRepository;
