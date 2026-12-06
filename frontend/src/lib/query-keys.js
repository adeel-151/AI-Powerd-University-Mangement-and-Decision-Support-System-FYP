/**
 * Shared React Query cache keys across REST views and WebSocket live sync
 */
export const QUERY_KEYS = {
  NOTIFICATIONS_USER: ['notifications-user'],
  NOTIFICATIONS_PAGE: ['student-notifications-page'],
  ANNOUNCEMENTS_LIST: ['announcements-list'],
  ANNOUNCEMENTS_TEACHER: ['teacher-announcements-page'],
  DEPT_COMPLAINTS_LIST: ['dept-complaints-list'],
  DEPT_COMPLAINTS_SUMMARY: ['dept-complaints-summary'],
  STUDENT_COMPLAINTS: ['student-complaints'],
  TIMETABLE_STUDIO: ['timetable-studio-slots'],
  TIMETABLE_SLOTS: ['timetable-slots'],
  ATTENDANCE_SESSIONS: ['attendance-sessions'],
  STUDENT_RESULTS: ['student-results'],
  STUDENT_ASSESSMENTS: ['student-assessments-all'],
  QUESTIONS_BANK: ['questions-bank'],
  FEATURE_FLAGS: ['system-feature-flags'],
  SYSTEM_SETTINGS: ['system-settings'],
  SYSTEM_METRICS: ['system-live-metrics'],
  SYSTEM_JOBS: ['system-jobs'],
  SYSTEM_BACKUPS: ['system-backups'],
  ADMIN_OVERVIEW: ['admin-institutional-overview'],
  ADMIN_AUDIT_LOGS: ['admin-recent-audit-logs'],
  EXAMS_LIST: ['exams-list'],
  DEPT_EXAMS_LIST: ['dept-exams-list'],
  AI_RISK_ASSESSMENTS: ['ai-risk-assessments'],
};
