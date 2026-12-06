const AssessmentsService = require('./assessments.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class AssessmentsController {
  static listAssessments = asyncHandler(async (req, res) => {
    const result = await AssessmentsService.listAssessments(req.query, req.user);
    return ApiResponse.paginated(
      res,
      result.assessments,
      result.pagination,
      'Assessments retrieved successfully'
    );
  });

  static getAssessmentById = asyncHandler(async (req, res) => {
    const assessment = await AssessmentsService.getAssessmentById(req.params.id, req.user);
    return ApiResponse.success(res, assessment, 'Assessment details retrieved successfully');
  });

  static createAssessment = asyncHandler(async (req, res) => {
    const assessment = await AssessmentsService.createAssessment(req.body, req.user, req);
    return ApiResponse.created(res, assessment, 'Assessment created successfully');
  });

  static updateAssessment = asyncHandler(async (req, res) => {
    const assessment = await AssessmentsService.updateAssessment(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, assessment, 'Assessment updated successfully');
  });

  static deleteAssessment = asyncHandler(async (req, res) => {
    const result = await AssessmentsService.deleteAssessment(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Assessment deleted successfully');
  });

  // Student Attempt Handlers
  static startAttempt = asyncHandler(async (req, res) => {
    const attempt = await AssessmentsService.startAttempt(req.params.id, req.user, req);
    return ApiResponse.created(res, attempt, 'Assessment attempt started successfully');
  });

  static saveAttemptAnswers = asyncHandler(async (req, res) => {
    const result = await AssessmentsService.saveAttemptAnswers(
      req.params.id,
      req.body.answers,
      req.user
    );
    return ApiResponse.success(res, result, 'Attempt answers autosaved successfully');
  });

  static submitAttempt = asyncHandler(async (req, res) => {
    const result = await AssessmentsService.submitAttempt(
      req.params.id,
      req.body.answers,
      req.user,
      req
    );
    return ApiResponse.success(res, result, 'Quiz submitted and auto-graded successfully');
  });

  static getAttemptResults = asyncHandler(async (req, res) => {
    const results = await AssessmentsService.getAttemptResults(req.params.attemptId, req.user);
    return ApiResponse.success(res, results, 'Attempt score and results retrieved');
  });

  // Grading & Gradebook Handlers
  static getSubmissionsOverview = asyncHandler(async (req, res) => {
    const overview = await AssessmentsService.getSubmissionsOverview(req.params.id);
    return ApiResponse.success(res, overview, 'Submissions and grading overview retrieved');
  });

  static getSectionGradebook = asyncHandler(async (req, res) => {
    const gradebook = await AssessmentsService.getSectionGradebook(req.params.sectionId);
    return ApiResponse.success(res, gradebook, 'Section gradebook consolidated matrix retrieved');
  });

  static updateGradebookWeights = asyncHandler(async (req, res) => {
    const weights = await AssessmentsService.updateGradebookWeights(
      req.params.sectionId,
      req.body,
      req.user,
      req
    );
    return ApiResponse.success(res, weights, 'Gradebook weights updated successfully');
  });

  // Anti-Cheat & Proctoring Handlers
  static recordViolation = asyncHandler(async (req, res) => {
    const result = await AssessmentsService.recordViolation(
      req.params.attemptId,
      req.body,
      req.user,
      req
    );
    const message = result.terminated
      ? 'Security violation recorded. Assessment terminated due to policy breach.'
      : `Security violation recorded. ${result.strikesRemaining} strikes remaining.`;
    return ApiResponse.success(res, result, message);
  });

  static getAssessmentAntiCheatRecords = asyncHandler(async (req, res) => {
    const records = await AssessmentsService.getAssessmentAntiCheatRecords(req.params.id);
    return ApiResponse.success(res, records, 'Assessment anti-cheat forensic records retrieved');
  });

  static overrideAntiCheat = asyncHandler(async (req, res) => {
    const updated = await AssessmentsService.overrideAntiCheat(
      req.params.attemptId,
      req.body,
      req.user,
      req
    );
    return ApiResponse.success(res, updated, 'Anti-cheat status updated successfully');
  });
  static submitAssignment = asyncHandler(async (req, res) => {
    const result = await AssessmentsService.submitAssignment(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, result, 'Assignment submitted successfully');
  });
}

module.exports = AssessmentsController;
