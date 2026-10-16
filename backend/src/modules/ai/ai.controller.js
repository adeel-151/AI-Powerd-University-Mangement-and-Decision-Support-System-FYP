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
    const result = await AiService.chatWithCopilot(req.body, req.user);
    return ApiResponse.success(res, result, 'AI Copilot response generated');
  });

  static generateQuestions = asyncHandler(async (req, res) => {
    const result = await AiService.generateQuestions(req.body, req.user);
    return ApiResponse.success(res, result, 'Draft assessment items generated via AI');
  });

  static triageComplaint = asyncHandler(async (req, res) => {
    const triage = await AiService.triageComplaint(req.body);
    return ApiResponse.success(res, triage, 'Automated complaint triage analysis completed');
  });

  static listRiskAssessments = asyncHandler(async (req, res) => {
    const assessments = await AiService.listRiskAssessments(req.query);
    return ApiResponse.success(res, assessments, 'Student early-warning risk analytics retrieved');
  });
}

module.exports = AiController;
