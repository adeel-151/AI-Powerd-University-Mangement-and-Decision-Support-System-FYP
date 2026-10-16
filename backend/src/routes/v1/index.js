const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('../../modules/auth/auth.routes');
const usersRoutes = require('../../modules/users/users.routes');
const facultiesRoutes = require('../../modules/university/faculties/faculties.routes');
const departmentsRoutes = require('../../modules/university/departments/departments.routes');
const programsRoutes = require('../../modules/university/programs/programs.routes');
const academicSessionsRoutes = require('../../modules/academic-sessions/academic-sessions.routes');
const roomsRoutes = require('../../modules/university/rooms/rooms.routes');
const coursesRoutes = require('../../modules/university/courses/courses.routes');
const sectionsRoutes = require('../../modules/university/sections/sections.routes');

const router = express.Router();

// System Health
router.use('/health', healthRoutes);

// Authentication & Users
router.use('/auth', authRoutes);
router.use('/users', usersRoutes);

// Academic Hierarchy & Facilities (Phase 3)
router.use('/faculties', facultiesRoutes);
router.use('/departments', departmentsRoutes);
router.use('/programs', programsRoutes);
router.use('/academic-sessions', academicSessionsRoutes);
router.use('/rooms', roomsRoutes);
router.use('/courses', coursesRoutes);
router.use('/sections', sectionsRoutes);

// Remaining Phase Modules:
// router.use('/students', studentsRoutes);
// router.use('/teachers', teachersRoutes);
// router.use('/enrollments', enrollmentsRoutes);
// router.use('/attendance', attendanceRoutes);
// router.use('/timetable', timetableRoutes);
// router.use('/assignments', assignmentsRoutes);
// router.use('/submissions', submissionsRoutes);
// router.use('/questions', questionsRoutes);
// router.use('/exams', examsRoutes);
// router.use('/results', resultsRoutes);
// router.use('/complaints', complaintsRoutes);
// router.use('/announcements', announcementsRoutes);
// router.use('/notifications', notificationsRoutes);
// router.use('/analytics', analyticsRoutes);
// router.use('/ai', aiRoutes);
// router.use('/audit-logs', auditLogsRoutes);

module.exports = router;
