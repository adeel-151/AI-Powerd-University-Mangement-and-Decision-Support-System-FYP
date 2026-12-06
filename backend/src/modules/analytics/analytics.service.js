const AnalyticsRepository = require('./analytics.repository');

class AnalyticsService {
  static async getOverview() {
    return AnalyticsRepository.getInstitutionalOverview();
  }

  static async getAttendanceRiskCohort(limit, teacherId, departmentId) {
    return AnalyticsRepository.getAttendanceRiskCohort(
      limit ? parseInt(limit, 10) : 50,
      teacherId ? parseInt(teacherId, 10) : null,
      departmentId ? parseInt(departmentId, 10) : null
    );
  }

  static async getGpaDistribution(departmentId) {
    return AnalyticsRepository.getGpaDistribution(
      departmentId ? parseInt(departmentId, 10) : null
    );
  }

  static async getDepartmentPerformance() {
    return AnalyticsRepository.getDepartmentPerformance();
  }
}

module.exports = AnalyticsService;
