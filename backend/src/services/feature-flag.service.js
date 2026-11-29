/**
 * UniSmart AI - Dynamic Feature Flags Service
 * Allows toggling system capabilities dynamically at runtime with PostgreSQL persistence
 */

const { pool } = require('../database/pool');
const logger = require('../config/logger');

const DEFAULT_FLAGS = {
  ai_decision_support: {
    enabled: true,
    name: 'AI Decision Support & At-Risk Predictor',
    description: 'Enables machine learning student risk analytics and automated recommendations.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  },
  student_self_registration: {
    enabled: true,
    name: 'Student Self-Registration',
    description: 'Allows active students to enroll in courses for the current semester.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  },
  grade_submission_freeze: {
    enabled: false,
    name: 'Final Grade Submission Freeze',
    description: 'Locks grade entry across all faculties for end-of-term grading audit.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  },
  maintenance_mode: {
    enabled: false,
    name: 'System Maintenance Mode',
    description: 'Restricts non-admin users from accessing mutations during maintenance.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  },
  online_attendance_qr: {
    enabled: true,
    name: 'Dynamic QR Attendance',
    description: 'Enables real-time QR code generation for classroom attendance verification.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  },
  chatbot_streaming: {
    enabled: true,
    name: 'AI Assistant WebSocket Streaming',
    description: 'Streams AI query tokens live via WebSocket connections.',
    updatedAt: new Date().toISOString(),
    updatedBy: 'system',
  },
};

class FeatureFlagService {
  constructor() {
    this.flags = new Map();
    for (const [key, value] of Object.entries(DEFAULT_FLAGS)) {
      this.flags.set(key, { ...value, key });
    }
  }

  /**
   * Get all feature flags
   * @returns {Object[]}
   */
  getAllFlags() {
    return Array.from(this.flags.values());
  }

  /**
   * Check if a specific feature flag is active
   * @param {string} flagKey
   * @returns {boolean}
   */
  isEnabled(flagKey) {
    const flag = this.flags.get(flagKey);
    return flag ? Boolean(flag.enabled) : false;
  }

  /**
   * Get details for a single flag
   * @param {string} flagKey
   * @returns {Object|null}
   */
  getFlag(flagKey) {
    return this.flags.get(flagKey) || null;
  }

  /**
   * Load persisted feature flags from system_settings table on boot
   */
  async loadFromDatabase() {
    try {
      const res = await pool.query(
        `SELECT value, updated_by, updated_at FROM system_settings WHERE key = 'feature_flags'`
      );
      const row = res.rows[0];
      if (!row || !row.value || typeof row.value !== 'object') {
        return;
      }
      for (const [key, saved] of Object.entries(row.value)) {
        const existing = this.flags.get(key);
        if (typeof saved === 'boolean') {
          if (existing) {
            existing.enabled = saved;
            existing.updatedBy = row.updated_by || existing.updatedBy;
            existing.updatedAt = row.updated_at ? new Date(row.updated_at).toISOString() : existing.updatedAt;
          }
        } else if (saved && typeof saved === 'object') {
          this.flags.set(key, {
            key,
            name: saved.name || existing?.name || key.replace(/_/g, ' ').toUpperCase(),
            description: saved.description || existing?.description || 'Dynamic feature flag',
            enabled: Boolean(saved.enabled),
            updatedAt: saved.updatedAt || existing?.updatedAt || new Date().toISOString(),
            updatedBy: saved.updatedBy || existing?.updatedBy || 'system',
          });
        }
      }
    } catch (err) {
      logger.warn(`FeatureFlagService DB hydration skipped: ${err.message}`);
    }
  }

  /**
   * Persist current feature flags map into system_settings table
   */
  async _persistToDatabase(updatedBy = 'admin') {
    if (process.env.JEST_WORKER_ID && process.env.RUN_DB_INTEGRATION !== 'true') {
      return;
    }
    try {
      const serialized = {};
      for (const [k, v] of this.flags.entries()) {
        serialized[k] = {
          enabled: v.enabled,
          name: v.name,
          description: v.description,
          updatedAt: v.updatedAt,
          updatedBy: v.updatedBy,
        };
      }
      await pool.query(
        `INSERT INTO system_settings (key, value, description, updated_by, updated_at)
         VALUES ('feature_flags', $1::jsonb, 'Runtime-persisted feature flag overrides', $2, CURRENT_TIMESTAMP)
         ON CONFLICT (key) DO UPDATE SET
           value = EXCLUDED.value,
           updated_by = EXCLUDED.updated_by,
           updated_at = CURRENT_TIMESTAMP`,
        [JSON.stringify(serialized), updatedBy]
      );
    } catch (err) {
      logger.warn(`FeatureFlagService DB persistence skipped: ${err.message}`);
    }
  }

  /**
   * Update feature flag state and persist to DB
   * @param {string} flagKey
   * @param {boolean} enabled
   * @param {string} [updatedBy='admin']
   */
  async setFlag(flagKey, enabled, updatedBy = 'admin') {
    const existing = this.flags.get(flagKey);
    if (!existing) {
      this.flags.set(flagKey, {
        key: flagKey,
        enabled: Boolean(enabled),
        name: flagKey.replace(/_/g, ' ').toUpperCase(),
        description: 'Dynamic user-defined flag',
        updatedAt: new Date().toISOString(),
        updatedBy,
      });
    } else {
      existing.enabled = Boolean(enabled);
      existing.updatedAt = new Date().toISOString();
      existing.updatedBy = updatedBy;
    }

    await this._persistToDatabase(updatedBy);
    return this.flags.get(flagKey);
  }
}

const featureFlagService = new FeatureFlagService();

module.exports = {
  featureFlagService,
  FeatureFlagService,
};
