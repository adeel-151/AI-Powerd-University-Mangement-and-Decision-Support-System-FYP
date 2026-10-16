const AnalyticsRepository = require('./analytics.repository');

class AnalyticsService {
  static async getOverview() {
    return AnalyticsRepository.getInstitutionalOverview();
  }

  static async getAttendanceRiskCohort(limit) {
    return AnalyticsRepository.getAttendanceRiskCohort(limit ? parseInt(limit, 10) : 50);
  }

  static async getGpaDistribution() {
    return AnalyticsRepository.getGpaDistribution();
  }

  static async getDepartmentPerformance() {
    return AnalyticsRepository.getDepartmentPerformance();
  }
}

module.exports = AnalyticsService;
