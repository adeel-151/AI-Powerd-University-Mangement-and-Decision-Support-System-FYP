const AiService = require('./ai.service');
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
    const result = await AiService.analyzeProctoringTelemetry(req.body, req.user);
    return ApiResponse.success(res, result, 'Proctoring integrity telemetry evaluated');
  });
}

module.exports = AiController;

