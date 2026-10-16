const QuestionsService = require('./questions.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');

class QuestionsController {
  static listQuestions = asyncHandler(async (req, res) => {
    const result = await QuestionsService.listQuestions(req.query);
    return ApiResponse.paginated(res, result.questions, result.pagination, 'Question bank items retrieved successfully');
  });

  static getQuestionById = asyncHandler(async (req, res) => {
    const question = await QuestionsService.getQuestionById(req.params.id);
    return ApiResponse.success(res, question, 'Question item retrieved successfully');
  });

  static createQuestion = asyncHandler(async (req, res) => {
    const question = await QuestionsService.createQuestion(req.body, req.user, req);
    return ApiResponse.created(res, question, 'Question item added to bank successfully');
  });

  static updateQuestion = asyncHandler(async (req, res) => {
    const question = await QuestionsService.updateQuestion(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, question, 'Question item updated successfully');
  });

  static approveQuestion = asyncHandler(async (req, res) => {
    const question = await QuestionsService.approveQuestion(
      req.params.id,
      req.body.approvalStatus,
      req.body.reviewNotes,
      req.user,
      req
    );
    return ApiResponse.success(res, question, 'Question approval status updated successfully');
  });

  static deleteQuestion = asyncHandler(async (req, res) => {
    const result = await QuestionsService.deleteQuestion(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Question item removed from bank');
  });
}

module.exports = QuestionsController;
