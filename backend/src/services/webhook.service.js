const crypto = require('crypto');
const logger = require('../config/logger');
const AuditService = require('./audit.service');

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'unismart-webhook-secret-key-2026';

class WebhookService {
  /**
   * Verify HMAC-SHA256 signature of incoming webhook
   * @param {string} payload - Raw stringified body
   * @param {string} signature - Header signature (e.g. 'sha256=...')
   * @returns {boolean}
   */
  static verifySignature(payload, signature) {
    if (!signature) return false;

    const cleanedSignature = signature.startsWith('sha256=')
      ? signature.slice(7)
      : signature;

    const computed = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(typeof payload === 'string' ? payload : JSON.stringify(payload))
      .digest('hex');

    try {
      return crypto.timingSafeEqual(
        Buffer.from(cleanedSignature, 'hex'),
        Buffer.from(computed, 'hex')
      );
    } catch {
      return false;
    }
  }

  /**
   * Process incoming webhook event
   * @param {Object} event
   * @param {string} event.event - Event type (e.g. 'payment.received', 'ai.analysis.completed')
   * @param {Object} event.data - Event payload data
   * @param {import('express').Request} [req]
   */
  static async handleIncomingEvent({ event, data, req = null }) {
    logger.info(`Processing incoming webhook event: ${event}`, { data });

    let result = { processed: true, event };

    switch (event) {
      case 'payment.received': {
        // e.g. Fee challan paid by student via payment gateway
        const { studentId, amount, transactionId, semester } = data;
        logger.info(`Fee payment confirmed for student ${studentId}: PKR ${amount} (Txn: ${transactionId})`);

        await AuditService.log({
          actorId: null,
          action: 'WEBHOOK_PAYMENT_PROCESSED',
          entityName: 'student_fees',
          entityId: studentId,
          newValues: { amount, transactionId, semester },
          req,
        });

        result.message = `Fee payment of PKR ${amount} recorded successfully.`;
        break;
      }

      case 'ai.analysis.completed': {
        // e.g. External Deep Learning worker completed student risk assessment
        const { batchId, atRiskCount, modelVersion } = data;
        logger.info(`AI analysis batch completed: ${batchId}, at-risk students: ${atRiskCount}`);

        await AuditService.log({
          actorId: null,
          action: 'WEBHOOK_AI_ANALYSIS_COMPLETED',
          entityName: 'ai_analytics',
          entityId: batchId,
          newValues: { atRiskCount, modelVersion },
          req,
        });

        result.message = `AI batch ${batchId} synced with ${atRiskCount} alerts.`;
        break;
      }

      default:
        logger.warn(`Unhandled webhook event type: ${event}`);
        result = { processed: false, message: `Event '${event}' recognized but has no specific handler.` };
    }

    return result;
  }

  /**
   * Generate signature for outgoing webhook delivery
   * @param {Object} payload
   * @returns {string}
   */
  static signPayload(payload) {
    const raw = typeof payload === 'string' ? payload : JSON.stringify(payload);
    return `sha256=${crypto.createHmac('sha256', WEBHOOK_SECRET).update(raw).digest('hex')}`;
  }
}

module.exports = WebhookService;
