const AssignmentsService = require('./assignments.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');

class AssignmentsController {
  static listAssignments = asyncHandler(async (req, res) => {
    const result = await AssignmentsService.listAssignments(req.query, req.user);
    return ApiResponse.paginated(res, result.assignments, result.pagination, 'Assignments retrieved successfully');
  });

  static getAssignmentById = asyncHandler(async (req, res) => {
    const assignment = await AssignmentsService.getAssignmentById(req.params.id, req.user);
    return ApiResponse.success(res, assignment, 'Assignment retrieved successfully');
  });

  static createAssignment = asyncHandler(async (req, res) => {
    const assignment = await AssignmentsService.createAssignment(req.body, req.user, req);
    return ApiResponse.created(res, assignment, 'Assignment published successfully');
  });

  static updateAssignment = asyncHandler(async (req, res) => {
    const assignment = await AssignmentsService.updateAssignment(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, assignment, 'Assignment updated successfully');
  });

  static deleteAssignment = asyncHandler(async (req, res) => {
    const result = await AssignmentsService.deleteAssignment(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Assignment removed successfully');
  });

  static getAssignmentSubmissions = asyncHandler(async (req, res) => {
    const submissions = await AssignmentsService.getAssignmentSubmissions(req.params.id, req.user);
    return ApiResponse.success(res, submissions, 'Assignment submissions retrieved successfully');
  });
}

module.exports = AssignmentsController;
