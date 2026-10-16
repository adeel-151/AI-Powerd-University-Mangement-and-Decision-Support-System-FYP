/**
 * UniSmart AI - Dynamic Feature Flags Service
 * Allows toggling system capabilities dynamically at runtime without redeployment
 */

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
   * Update feature flag state
   * @param {string} flagKey
   * @param {boolean} enabled
   * @param {string} [updatedBy='admin']
   */
  setFlag(flagKey, enabled, updatedBy = 'admin') {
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
      return this.flags.get(flagKey);
    }

    existing.enabled = Boolean(enabled);
    existing.updatedAt = new Date().toISOString();
    existing.updatedBy = updatedBy;
    return existing;
  }
}

const featureFlagService = new FeatureFlagService();

module.exports = {
  featureFlagService,
  FeatureFlagService,
};
