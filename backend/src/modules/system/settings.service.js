const { query } = require('../../database/pool');
const AuditService = require('../../services/audit.service');
const { ValidationError, NotFoundError } = require('../../errors/app-error');
const logger = require('../../config/logger');

const DEFAULT_ATTENDANCE_THRESHOLD = {
  minimumPercentage: 75,
  criticalPercentage: 65,
  minimumSessionsForWarning: 2,
};

const DEFAULT_GRADING_SCALE = {
  passingPercentage: 50,
  scale: [
    { grade: 'A+', minPct: 90, gp: 4.0 },
    { grade: 'A', minPct: 85, gp: 4.0 },
    { grade: 'A-', minPct: 80, gp: 3.67 },
    { grade: 'B+', minPct: 75, gp: 3.33 },
    { grade: 'B', minPct: 70, gp: 3.0 },
    { grade: 'B-', minPct: 65, gp: 2.67 },
    { grade: 'C+', minPct: 60, gp: 2.33 },
    { grade: 'C', minPct: 55, gp: 2.0 },
    { grade: 'D', minPct: 50, gp: 1.0 },
    { grade: 'F', minPct: 0, gp: 0.0 },
  ],
};

class SettingsService {
  static async getSetting(key, fallbackValue = null) {
    try {
      const res = await query(
        `SELECT key, value, description, updated_by AS "updatedBy", updated_at AS "updatedAt"
         FROM system_settings
         WHERE key = $1`,
        [key]
      );
      if (res.rows[0]) {
        return res.rows[0];
      }
    } catch (err) {
      logger.warn(`Failed loading setting '${key}': ${err.message}`);
    }

    return fallbackValue !== null
      ? {
          key,
          value: fallbackValue,
          description: 'Default institutional fallback',
          updatedBy: 'system',
          updatedAt: null,
        }
      : null;
  }

  static async listAllSettings() {
    const res = await query(
      `SELECT key, value, description, updated_by AS "updatedBy", updated_at AS "updatedAt"
       FROM system_settings
       ORDER BY key ASC`
    );
    return res.rows;
  }

  static async getAttendanceThreshold() {
    const setting = await this.getSetting('attendance_threshold', DEFAULT_ATTENDANCE_THRESHOLD);
    const val = setting?.value || DEFAULT_ATTENDANCE_THRESHOLD;
    return {
      minimumPercentage: Number(val.minimumPercentage ?? 75),
      criticalPercentage: Number(val.criticalPercentage ?? 65),
      minimumSessionsForWarning: Number(val.minimumSessionsForWarning ?? 2),
    };
  }

  static async getGradingScale() {
    const setting = await this.getSetting('grading_scale', DEFAULT_GRADING_SCALE);
    const val = setting?.value || DEFAULT_GRADING_SCALE;
    const scale = Array.isArray(val.scale) && val.scale.length > 0
      ? [...val.scale].sort((a, b) => Number(b.minPct) - Number(a.minPct))
      : DEFAULT_GRADING_SCALE.scale;
    return {
      passingPercentage: Number(val.passingPercentage ?? 50),
      scale,
    };
  }

  static computeGradeFromScale(marksObtained, totalMarks, gradingConfig = DEFAULT_GRADING_SCALE) {
    const safeTotal = Number(totalMarks) > 0 ? Number(totalMarks) : 100;
    const pct = (Number(marksObtained) / safeTotal) * 100;
    const sorted = Array.isArray(gradingConfig?.scale)
      ? [...gradingConfig.scale].sort((a, b) => Number(b.minPct) - Number(a.minPct))
      : DEFAULT_GRADING_SCALE.scale;

    for (const band of sorted) {
      if (pct >= Number(band.minPct)) {
        return band.grade;
      }
    }
    return 'F';
  }

  static async updateSetting(key, value, currentUser, req) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new ValidationError('Setting value must be a structured JSON object.');
    }

    if (key === 'attendance_threshold') {
      const minPct = Number(value.minimumPercentage);
      const critPct = Number(value.criticalPercentage ?? 65);
      const minSessions = Number(value.minimumSessionsForWarning ?? 2);
      if (Number.isNaN(minPct) || minPct < 40 || minPct > 100) {
        throw new ValidationError('minimumPercentage must be between 40 and 100.');
      }
      if (Number.isNaN(critPct) || critPct < 0 || critPct > minPct) {
        throw new ValidationError('criticalPercentage must be between 0 and minimumPercentage.');
      }
      if (Number.isNaN(minSessions) || minSessions < 1 || minSessions > 20) {
        throw new ValidationError('minimumSessionsForWarning must be between 1 and 20.');
      }
      value = {
        minimumPercentage: minPct,
        criticalPercentage: critPct,
        minimumSessionsForWarning: minSessions,
      };
    } else if (key === 'grading_scale') {
      const passingPct = Number(value.passingPercentage ?? 50);
      if (Number.isNaN(passingPct) || passingPct < 30 || passingPct > 75) {
        throw new ValidationError('passingPercentage must be between 30 and 75.');
      }
      if (!Array.isArray(value.scale) || value.scale.length < 3) {
        throw new ValidationError('grading_scale.scale must contain at least 3 grade bands.');
      }
      value = {
        passingPercentage: passingPct,
        scale: value.scale.map((b) => ({
          grade: String(b.grade).trim(),
          minPct: Number(b.minPct),
          gp: Number(b.gp ?? 0),
        })),
      };
    }

    const previous = await this.getSetting(key);
    if (!previous && !['attendance_threshold', 'grading_scale', 'feature_flags'].includes(key)) {
      throw new NotFoundError(`System setting '${key}' does not exist.`);
    }

    const updatedBy = currentUser?.email || 'super_admin';
    const res = await query(
      `INSERT INTO system_settings (key, value, updated_by, updated_at)
       VALUES ($1, $2::jsonb, $3, CURRENT_TIMESTAMP)
       ON CONFLICT (key) DO UPDATE SET
         value = EXCLUDED.value,
         updated_by = EXCLUDED.updated_by,
         updated_at = CURRENT_TIMESTAMP
       RETURNING key, value, description, updated_by AS "updatedBy", updated_at AS "updatedAt"`,
      [key, JSON.stringify(value), updatedBy]
    );

    await AuditService.log({
      actorId: currentUser?.id || null,
      action: 'SYSTEM_SETTING_UPDATED',
      entityName: 'system_settings',
      entityId: key,
      oldValues: previous?.value || null,
      newValues: value,
      req,
    });

    return res.rows[0];
  }
}

module.exports = {
  SettingsService,
  DEFAULT_ATTENDANCE_THRESHOLD,
  DEFAULT_GRADING_SCALE,
};
