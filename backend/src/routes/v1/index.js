const express = require('express');
const { StatusCodes } = require('http-status-codes');

const router = express.Router();

// Health check for v1
router.get('/health', (_req, res) => {
  res.status(StatusCodes.OK).json({
    success: true,
    message: 'API v1 is operational',
    version: 'v1',
    timestamp: new Date().toISOString(),
  });
});

// TODO: Mount module routes as they are implemented
// router.use('/auth', authRoutes);
// router.use('/users', usersRoutes);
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
