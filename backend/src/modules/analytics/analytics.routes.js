const express = require('express');
const AnalyticsController = require('./analytics.controller');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// All analytics endpoints require Administrator or Faculty access
router.use(authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER));

// High-level institutional dashboard metrics
router.get('/dashboard', AnalyticsController.getOverview);

// Early-warning attendance risk analytics (<75%) & Sec. 10.2 alias
router.get('/attendance-risk', AnalyticsController.getAttendanceRisk);
router.get('/attendance', AnalyticsController.getAttendanceRisk);

// University-wide GPA distribution
router.get('/gpa-distribution', AnalyticsController.getGpaDistribution);

// Department-level metrics & Sec. 10.2 alias
router.get('/department-performance', AnalyticsController.getDepartmentPerformance);
router.get('/performance', AnalyticsController.getDepartmentPerformance);

module.exports = router;
