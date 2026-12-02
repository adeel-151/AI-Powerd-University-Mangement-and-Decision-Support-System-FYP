const AiService = require('./ai.service');
const { jobQueueService } = require('../../services/job-queue.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class AiController {
  static listConversations = asyncHandler(async (req, res) => {
    const conversations = await AiService.listConversations(req.user.id);
    return ApiResponse.success(res, conversations, 'AI Copilot conversation history retrieved');
  });

  static getConversationMessages = asyncHandler(async (req, res) => {
    const data = await AiService.getConversationMessages(req.params.id, req.user.id);
    return ApiResponse.success(res, data, 'Conversation message thread retrieved');
  });

  static chatWithCopilot = asyncHandler(async (req, res) => {
    const result = await AiService.chatWithCopilot(req.body, req.user, req);
    return ApiResponse.success(res, result, 'AI Copilot response generated');
  });

  static streamChatWithCopilot = asyncHandler(async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (res.flushHeaders) res.flushHeaders();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    const emit = (eventName, payload) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      await AiService.streamCopilotChat(req.body, req.user, req, emit);
    } catch (err) {
      emit('error', { message: err.message || 'AI streaming failed' });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  static generateQuestions = asyncHandler(async (req, res) => {
    const result = await AiService.generateQuestions(req.body, req.user);
    return ApiResponse.success(res, result, 'Draft assessment items generated via AI');
  });

  static triageComplaint = asyncHandler(async (req, res) => {
    const triage = await AiService.triageComplaint(req.body, req.user, req);
    return ApiResponse.success(res, triage, 'Automated complaint triage analysis completed');
  });

  static submitMessageFeedback = asyncHandler(async (req, res) => {
    const updated = await AiService.submitMessageFeedback(
      req.params.id,
      req.body.rating,
      req.user,
      req
    );
    return ApiResponse.success(res, updated, 'AI response feedback recorded');
  });

  static getGovernanceMetrics = asyncHandler(async (_req, res) => {
    const metrics = await AiService.getGovernanceMetrics();
    return ApiResponse.success(res, metrics, 'AI observability and token telemetry retrieved');
  });

  static getEvaluationReport = asyncHandler(async (_req, res) => {
    const report = await AiService.getEvaluationReport();
    return ApiResponse.success(res, report, 'AI evaluation dataset benchmarks retrieved');
  });

  static listRiskAssessments = asyncHandler(async (req, res) => {
    const assessments = await AiService.listRiskAssessments(req.query, req.user);
    return ApiResponse.success(res, assessments, 'Student early-warning risk analytics retrieved');
  });

  static getRiskTelemetry = asyncHandler(async (req, res) => {
    const telemetry = await AiService.getRiskTelemetrySummary(req.query, req.user);
    return ApiResponse.success(res, telemetry, 'Executive risk telemetry summary retrieved');
  });

  static recalculateRisks = asyncHandler(async (req, res) => {
    if (req.query?.async === 'true' || req.body?.async === true) {
      const job = await jobQueueService.enqueue(
        'risk_recalculation',
        { filters: req.body || {}, actor: req.user },
        req.user?.id || null
      );
      return ApiResponse.success(res, { job }, 'Risk recalculation queued as background job', 202);
    }
    const result = await AiService.recalculateAllRisks(req.body, req.user, req);
    return ApiResponse.success(res, result, 'Student dropout risks successfully recomputed');
  });

  static toggleRiskFlag = asyncHandler(async (req, res) => {
    const updated = await AiService.toggleRiskFlag(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, updated, 'Student risk flag updated successfully');
  });

  static sendRiskWarning = asyncHandler(async (req, res) => {
    const result = await AiService.sendRiskWarningNotification(req.body, req.user, req);
    return ApiResponse.success(res, result, 'Low-attendance academic warning dispatched');
  });

  static optimizeTimetable = asyncHandler(async (req, res) => {
    const result = await AiService.optimizeTimetable(req.body, req.user);
    return ApiResponse.success(res, result, 'Intelligent timetable schedule optimized');
  });

  static analyzeProctoringTelemetry = asyncHandler(async (req, res) => {
    const result = await AiService.analyzeProctoringTelemetry(req.body, req.user, req);
    return ApiResponse.success(res, result, 'Proctoring integrity telemetry evaluated');
  });
}

module.exports = AiController;

