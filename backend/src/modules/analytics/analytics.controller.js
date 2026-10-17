const AnalyticsService = require('./analytics.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class AnalyticsController {
  static getOverview = asyncHandler(async (_req, res) => {
    const overview = await AnalyticsService.getOverview();
    return ApiResponse.success(res, overview, 'Institutional overview metrics retrieved');
  });

  static getAttendanceRisk = asyncHandler(async (req, res) => {
    const riskCohort = await AnalyticsService.getAttendanceRiskCohort(
      req.query.limit,
      req.query.teacherId
    );
    return ApiResponse.success(res, riskCohort, 'Students with attendance risk (< 75%) retrieved');
  });

  static getGpaDistribution = asyncHandler(async (_req, res) => {
    const distribution = await AnalyticsService.getGpaDistribution();
    return ApiResponse.success(res, distribution, 'Institutional GPA distribution retrieved');
  });

  static getDepartmentPerformance = asyncHandler(async (_req, res) => {
    const departmentKpis = await AnalyticsService.getDepartmentPerformance();
    return ApiResponse.success(res, departmentKpis, 'Department performance KPIs retrieved');
  });
}

module.exports = AnalyticsController;
