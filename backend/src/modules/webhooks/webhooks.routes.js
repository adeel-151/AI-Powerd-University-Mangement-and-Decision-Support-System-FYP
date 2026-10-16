const express = require('express');
const { StatusCodes } = require('http-status-codes');
const WebhookService = require('../../services/webhook.service');
const logger = require('../../config/logger');

const router = express.Router();

/**
 * Health check for webhooks endpoint
 */
router.get('/health', (_req, res) => {
  return res.status(StatusCodes.OK).json({
    success: true,
    message: 'UniSmart AI Webhook Receiver is active and listening.',
  });
});

/**
 * POST /api/v1/webhooks
 * Secure incoming webhook receiver
 */
router.post('/', async (req, res) => {
  const signature = req.headers['x-hub-signature-256'] || req.headers['x-webhook-signature'];

  // In production or test environments, verify signature if provided
  if (signature) {
    const isValid = WebhookService.verifySignature(req.body, signature);
    if (!isValid) {
      logger.warn('Webhook received with invalid HMAC signature.');
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        errorCode: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Webhook signature verification failed.',
      });
    }
  }

  const { event, data } = req.body;

  if (!event || !data) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      success: false,
      errorCode: 'INVALID_WEBHOOK_PAYLOAD',
      message: "Webhook payload must contain 'event' (string) and 'data' (object).",
    });
  }

  try {
    const result = await WebhookService.handleIncomingEvent({
      event,
      data,
      req,
    });

    return res.status(StatusCodes.OK).json({
      success: true,
      data: result,
    });
  } catch (err) {
    logger.error('Error handling webhook event:', err);
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: 'Failed to process webhook event.',
      error: err.message,
    });
  }
});

module.exports = router;
