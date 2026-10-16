const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('../../modules/auth/auth.routes');
const usersRoutes = require('../../modules/users/users.routes');

const router = express.Router();

// System Health
router.use('/health', healthRoutes);

// Authentication & Identity
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);

// Subsequent Phase Routes:
// router.use('/students', studentsRoutes);
// router.use('/teachers', teachersRoutes);
// router.use('/faculties', facultiesRoutes);
// router.use('/departments', departmentsRoutes);
// router.use('/programs', programsRoutes);
// router.use('/courses', coursesRoutes);
// router.use('/sections', sectionsRoutes);
// router.use('/rooms', roomsRoutes);
// router.use('/academic-sessions', academicSessionsRoutes);
// router.use('/enrollments', enrollmentsRoutes);
// router.use('/attendance', attendanceRoutes);
// router.use('/assignments', assignmentsRoutes);
// router.use('/submissions', submissionsRoutes);
// router.use('/questions', questionsRoutes);
// router.use('/exams', examsRoutes);
// router.use('/results', resultsRoutes);
// router.use('/timetable', timetableRoutes);
// router.use('/complaints', complaintsRoutes);
// router.use('/announcements', announcementsRoutes);
// router.use('/notifications', notificationsRoutes);
// router.use('/analytics', analyticsRoutes);
// router.use('/ai', aiRoutes);
// router.use('/audit-logs', auditLogsRoutes);

module.exports = router;
