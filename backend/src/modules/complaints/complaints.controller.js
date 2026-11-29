const ComplaintsService = require('./complaints.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class ComplaintsController {
  static listComplaints = asyncHandler(async (req, res) => {
    const result = await ComplaintsService.listComplaints(req.query, req.user);
    return ApiResponse.paginated(res, result.complaints, result.pagination, 'Grievance tickets retrieved successfully');
  });

  static getComplaintById = asyncHandler(async (req, res) => {
    const complaint = await ComplaintsService.getComplaintById(req.params.id, req.user);
    return ApiResponse.success(res, complaint, 'Grievance ticket and lifecycle history retrieved');
  });

  static createComplaint = asyncHandler(async (req, res) => {
    const complaint = await ComplaintsService.createComplaint(req.body, req.user, req);
    return ApiResponse.created(res, complaint, 'Grievance ticket submitted and AI triaged successfully');
  });

  static updateStatus = asyncHandler(async (req, res) => {
    const updated = await ComplaintsService.updateStatus(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, updated, 'Grievance ticket status updated successfully');
  });

  static submitFeedback = asyncHandler(async (req, res) => {
    const updated = await ComplaintsService.submitFeedback(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, updated, 'Resolution feedback recorded successfully');
  });

  static getSummaryStats = asyncHandler(async (req, res) => {
    const stats = await ComplaintsService.getSummaryStats(req.user);
    return ApiResponse.success(res, stats, 'Complaints overview metrics retrieved successfully');
  });
}

module.exports = ComplaintsController;
