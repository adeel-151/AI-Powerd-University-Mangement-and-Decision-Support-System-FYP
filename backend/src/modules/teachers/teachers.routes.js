const express = require('express');
const TeachersController = require('./teachers.controller');
const {
  createTeacherSchema,
  updateTeacherSchema,
  queryTeacherSchema,
  bulkValidateTeacherSchema,
  bulkImportTeacherSchema,
  bulkTeacherStatusSchema,
  allocateSectionSchema,
  resetTeacherPasswordSchema,
} = require('./teachers.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Faculty directory search & filter (Scoped to department for department_admin)
router.get(
  '/',
  scopeDepartment,
  validateRequest(queryTeacherSchema, 'query'),
  TeachersController.listTeachers
);

// Get unassigned sections available to allocate
router.get(
  '/unassigned-sections',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  TeachersController.getUnassignedSections
);

// Bulk Validate Dry-Run (Admins)
router.post(
  '/bulk-validate',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(bulkValidateTeacherSchema),
  TeachersController.validateBulk
);

// Bulk Import Commit (Admins)
router.post(
  '/bulk-import',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(bulkImportTeacherSchema),
  TeachersController.importBulk
);

// Bulk Status Update (Admins)
router.patch(
  '/bulk-status',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(bulkTeacherStatusSchema),
  TeachersController.bulkUpdateStatus
);

// Self faculty profile for authenticated teacher
router.get('/me', TeachersController.getCurrentTeacher);

// Get assigned sections for a teacher
router.get('/:id/sections', TeachersController.getAssignedSections);

// Allocate course section to teacher (Admins)
router.post(
  '/:id/allocate-section',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(allocateSectionSchema),
  TeachersController.allocateSection
);

// Deallocate course section from teacher (Admins)
router.delete(
  '/:id/sections/:sectionId',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  TeachersController.deallocateSection
);

// Get teacher by ID
router.get('/:id', TeachersController.getTeacherById);

// Create teacher profile (Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createTeacherSchema),
  TeachersController.createTeacher
);

// Update teacher profile (Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateTeacherSchema),
  TeachersController.updateTeacher
);

// Reset teacher account password (Admins)
router.post(
  '/:id/reset-password',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(resetTeacherPasswordSchema),
  TeachersController.resetPassword
);

module.exports = router;

