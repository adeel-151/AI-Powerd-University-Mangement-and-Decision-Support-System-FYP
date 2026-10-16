const SubmissionsService = require('./submissions.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');

class SubmissionsController {
  static listSubmissions = asyncHandler(async (req, res) => {
    const result = await SubmissionsService.listSubmissions(req.query, req.user);
    return ApiResponse.paginated(res, result.submissions, result.pagination, 'Submissions retrieved successfully');
  });

  static getSubmissionById = asyncHandler(async (req, res) => {
    const submission = await SubmissionsService.getSubmissionById(req.params.id, req.user);
    return ApiResponse.success(res, submission, 'Submission retrieved successfully');
  });

  static submitWork = asyncHandler(async (req, res) => {
    const submission = await SubmissionsService.submitWork(req.body, req.user, req);
    return ApiResponse.created(res, submission, 'Assignment solution submitted successfully');
  });

  static gradeSubmission = asyncHandler(async (req, res) => {
    const graded = await SubmissionsService.gradeSubmission(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, graded, 'Submission evaluated and graded successfully');
  });
}

module.exports = SubmissionsController;
