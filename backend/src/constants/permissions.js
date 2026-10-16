/**
 * UniSmart AI System Permission Constants
 * Mirrored from database/seeds/001_roles_permissions.sql
 */
const PERMISSIONS = {
  // Auth & Identity
  USERS_CREATE: 'users:create',
  USERS_READ: 'users:read',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  ROLES_ASSIGN: 'roles:assign',

  // Academics & Facilities
  FACULTIES_MANAGE: 'faculties:manage',
  PROGRAMS_MANAGE: 'programs:manage',
  SESSIONS_MANAGE: 'sessions:manage',
  COURSES_MANAGE: 'courses:manage',
  SECTIONS_MANAGE: 'sections:manage',
  ROOMS_MANAGE: 'rooms:manage',

  // Enrollments
  ENROLLMENTS_CREATE: 'enrollments:create',
  ENROLLMENTS_READ: 'enrollments:read',
  ENROLLMENTS_UPDATE: 'enrollments:update',

  // Attendance
  ATTENDANCE_CREATE: 'attendance:create',
  ATTENDANCE_READ: 'attendance:read',
  ATTENDANCE_UPDATE: 'attendance:update',

  // Assessments & Exams
  ASSIGNMENTS_CREATE: 'assignments:create',
  ASSIGNMENTS_SUBMIT: 'assignments:submit',
  ASSIGNMENTS_GRADE: 'assignments:grade',
  QUESTIONS_MANAGE: 'questions:manage',
  EXAMS_SCHEDULE: 'exams:schedule',
  RESULTS_RECORD: 'results:record',
  RESULTS_PUBLISH: 'results:publish',

  // Timetabling
  TIMETABLE_MANAGE: 'timetable:manage',
  TIMETABLE_VIEW: 'timetable:view',

  // Complaints & Grievances
  COMPLAINTS_CREATE: 'complaints:create',
  COMPLAINTS_REVIEW: 'complaints:review',
  COMPLAINTS_RESOLVE: 'complaints:resolve',

  // Communication
  ANNOUNCEMENTS_PUBLISH: 'announcements:publish',
  NOTIFICATIONS_RECEIVE: 'notifications:receive',

  // AI & Governance
  AI_COPILOT: 'ai:copilot',
  AI_GENERATE_QUESTIONS: 'ai:generate_questions',
  AI_RISK_ANALYTICS: 'ai:risk_analytics',
  AUDIT_READ: 'audit:read',
};

module.exports = PERMISSIONS;
