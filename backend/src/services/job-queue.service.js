const { query } = require('../database/pool');
const { sendToRoom, sendToRole } = require('../websocket');
const { ROLES } = require('../constants/roles');
const logger = require('../config/logger');

class JobQueueService {
  constructor() {
    this.handlers = new Map();
    this.inMemoryJobs = new Map();
  }

  registerHandler(type, handlerFn) {
    this.handlers.set(type, handlerFn);
  }

  _emitJobUpdate(job) {
    try {
      sendToRoom('system:jobs', 'job_update', job);
      sendToRole(ROLES.SUPER_ADMIN, 'job_update', job);
    } catch (_err) {
      // Non-blocking WS emit
    }
  }

  async enqueue(type, payload = {}, createdBy = null) {
    if (!this.handlers.has(type)) {
      throw new Error(`No handler registered for background job type '${type}'.`);
    }

    let job;
    try {
      const res = await query(
        `INSERT INTO background_jobs (type, status, progress, created_by, payload)
         VALUES ($1, 'queued', 0, $2, $3::jsonb)
         RETURNING id, type, status, progress, created_by AS "createdBy", payload, result,
                   error_message AS "errorMessage", started_at AS "startedAt",
                   completed_at AS "completedAt", created_at AS "createdAt"`,
        [type, createdBy, JSON.stringify(payload || {})]
      );
      job = res.rows[0];
    } catch (dbErr) {
      logger.warn(`DB background_jobs unavailable (${dbErr.message}); using memory fallback`);
      job = {
        id: Date.now(),
        type,
        status: 'queued',
        progress: 0,
        createdBy,
        payload,
        result: null,
        errorMessage: null,
        startedAt: null,
        completedAt: null,
        createdAt: new Date().toISOString(),
      };
    }

    this.inMemoryJobs.set(String(job.id), job);
    this._emitJobUpdate(job);

    // Execute asynchronously on next tick so API returns 202 immediately
    setTimeout(() => {
      this._processJob(job).catch((err) => {
        logger.error(`Background job #${job.id} (${type}) unexpected error: ${err.message}`);
      });
    }, 0);

    return job;
  }

  async _updateJob(jobId, fields) {
    const existing = this.inMemoryJobs.get(String(jobId)) || { id: jobId };
    const merged = { ...existing, ...fields };
    this.inMemoryJobs.set(String(jobId), merged);

    try {
      const sets = [];
      const params = [jobId];
      let idx = 2;

      if (fields.status !== undefined) {
        sets.push(`status = $${idx++}`);
        params.push(fields.status);
      }
      if (fields.progress !== undefined) {
        sets.push(`progress = $${idx++}`);
        params.push(fields.progress);
      }
      if (fields.result !== undefined) {
        sets.push(`result = $${idx++}::jsonb`);
        params.push(JSON.stringify(fields.result));
      }
      if (fields.errorMessage !== undefined) {
        sets.push(`error_message = $${idx++}`);
        params.push(fields.errorMessage);
      }
      if (fields.startedAt !== undefined) {
        sets.push(`started_at = $${idx++}`);
        params.push(fields.startedAt);
      }
      if (fields.completedAt !== undefined) {
        sets.push(`completed_at = $${idx++}`);
        params.push(fields.completedAt);
      }

      if (sets.length > 0) {
        const res = await query(
          `UPDATE background_jobs
           SET ${sets.join(', ')}, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1
           RETURNING id, type, status, progress, created_by AS "createdBy", payload, result,
                     error_message AS "errorMessage", started_at AS "startedAt",
                     completed_at AS "completedAt", created_at AS "createdAt"`,
          params
        );
        if (res.rows[0]) {
          this.inMemoryJobs.set(String(jobId), res.rows[0]);
          this._emitJobUpdate(res.rows[0]);
          return res.rows[0];
        }
      }
    } catch {
      // Memory fallback emit
    }

    this._emitJobUpdate(merged);
    return merged;
  }

  async _processJob(job) {
    const handler = this.handlers.get(job.type);
    if (!handler) return;

    await this._updateJob(job.id, {
      status: 'running',
      progress: 10,
      startedAt: new Date().toISOString(),
    });

    const reportProgress = async (pct) => {
      const clamped = Math.max(0, Math.min(99, Math.round(Number(pct) || 0)));
      await this._updateJob(job.id, { progress: clamped });
    };

    try {
      const result = await handler(job.payload || {}, reportProgress, job);
      await this._updateJob(job.id, {
        status: 'completed',
        progress: 100,
        result: result || { ok: true },
        completedAt: new Date().toISOString(),
      });
    } catch (err) {
      await this._updateJob(job.id, {
        status: 'failed',
        errorMessage: err?.message || 'Background job execution failed',
        completedAt: new Date().toISOString(),
      });
    }
  }

  async getJobById(id) {
    try {
      const res = await query(
        `SELECT id, type, status, progress, created_by AS "createdBy", payload, result,
                error_message AS "errorMessage", started_at AS "startedAt",
                completed_at AS "completedAt", created_at AS "createdAt"
         FROM background_jobs WHERE id = $1`,
        [id]
      );
      if (res.rows[0]) return res.rows[0];
    } catch {
      // Fallback to in-memory store
    }
    return this.inMemoryJobs.get(String(id)) || null;
  }

  async listRecentJobs(limit = 20) {
    try {
      const res = await query(
        `SELECT id, type, status, progress, created_by AS "createdBy", payload, result,
                error_message AS "errorMessage", started_at AS "startedAt",
                completed_at AS "completedAt", created_at AS "createdAt"
         FROM background_jobs
         ORDER BY created_at DESC
         LIMIT $1`,
        [limit]
      );
      return res.rows;
    } catch {
      return Array.from(this.inMemoryJobs.values())
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, limit);
    }
  }
}

const jobQueueService = new JobQueueService();

module.exports = {
  jobQueueService,
  JobQueueService,
};
