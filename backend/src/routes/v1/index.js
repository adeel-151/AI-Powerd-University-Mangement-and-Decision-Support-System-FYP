const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('../../modules/auth/auth.routes');
const usersRoutes = require('../../modules/users/users.routes');
const profileRoutes = require('../../modules/profile/profile.routes');
const facultiesRoutes = require('../../modules/university/faculties/faculties.routes');
const departmentsRoutes = require('../../modules/university/departments/departments.routes');
const programsRoutes = require('../../modules/university/programs/programs.routes');
const academicSessionsRoutes = require('../../modules/academic-sessions/academic-sessions.routes');
const roomsRoutes = require('../../modules/university/rooms/rooms.routes');
const coursesRoutes = require('../../modules/university/courses/courses.routes');
const sectionsRoutes = require('../../modules/university/sections/sections.routes');

const studentsRoutes = require('../../modules/students/students.routes');
const teachersRoutes = require('../../modules/teachers/teachers.routes');
const enrollmentsRoutes = require('../../modules/enrollments/enrollments.routes');
const attendanceRoutes = require('../../modules/attendance/attendance.routes');
const timetableRoutes = require('../../modules/timetable/timetable.routes');
const feesRoutes = require('../../modules/fees/fees.routes');

const assignmentsRoutes = require('../../modules/assessments/assignments/assignments.routes');
const assessmentsRoutes = require('../../modules/assessments/assessments.routes');
const submissionsRoutes = require('../../modules/assessments/submissions/submissions.routes');
const questionsRoutes = require('../../modules/assessments/questions/questions.routes');
const examsRoutes = require('../../modules/exams/exams.routes');
const resultsRoutes = require('../../modules/results/results.routes');

const complaintsRoutes = require('../../modules/complaints/complaints.routes');
const announcementsRoutes = require('../../modules/announcements/announcements.routes');
const notificationsRoutes = require('../../modules/notifications/notifications.routes');
const analyticsRoutes = require('../../modules/analytics/analytics.routes');
const aiRoutes = require('../../modules/ai/ai.routes');
const auditLogsRoutes = require('../../modules/audit/audit.routes');
const uploadsRoutes = require('../../modules/uploads/uploads.routes');
const featureFlagsRoutes = require('../../modules/system/feature-flags.routes');
const settingsRoutes = require('../../modules/system/settings.routes');
const metricsRoutes = require('../../modules/system/metrics.routes');
const backupRoutes = require('../../modules/system/backup.routes');
const jobsRoutes = require('../../modules/system/jobs.routes');
const webhooksRoutes = require('../../modules/webhooks/webhooks.routes');

const router = express.Router();

// System Health
router.use('/health', healthRoutes);

// Authentication & Users (Phase 2)
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/profile', profileRoutes);

// Academic Hierarchy & Facilities (Phase 3)
router.use('/faculties', facultiesRoutes);
router.use('/departments', departmentsRoutes);
router.use('/programs', programsRoutes);
router.use('/academic-sessions', academicSessionsRoutes);
router.use('/rooms', roomsRoutes);
router.use('/courses', coursesRoutes);
router.use('/sections', sectionsRoutes);

// Profiles & Academic Operations (Phase 4)
router.use('/students', studentsRoutes);
router.use('/teachers', teachersRoutes);
router.use('/enrollments', enrollmentsRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/timetable', timetableRoutes);
router.use('/fees', feesRoutes);

// Coursework, Question Bank, Assessments & Examinations (Phase 5)
router.use('/assessments', assessmentsRoutes);
router.use('/assignments', assignmentsRoutes);
router.use('/submissions', submissionsRoutes);
router.use('/questions', questionsRoutes);
router.use('/exams', examsRoutes);
router.use('/results', resultsRoutes);

// Communication, Grievances, Analytics & AI Services (Phase 6)
router.use('/complaints', complaintsRoutes);
router.use('/announcements', announcementsRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/ai', aiRoutes);
router.use('/audit-logs', auditLogsRoutes);
router.use('/uploads', uploadsRoutes);

// Enterprise System Management & Observability
router.use('/system/feature-flags', featureFlagsRoutes);
router.use('/system/settings', settingsRoutes);
router.use('/system/backup', backupRoutes);
router.use('/system/jobs', jobsRoutes);
router.use('/metrics', metricsRoutes);
router.use('/webhooks', webhooksRoutes);

module.exports = router;
