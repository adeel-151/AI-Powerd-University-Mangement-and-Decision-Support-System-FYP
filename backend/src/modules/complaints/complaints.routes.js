const express = require('express');
const ComplaintsController = require('./complaints.controller');
const {
  createComplaintSchema,
  updateComplaintStatusSchema,
  complaintFeedbackSchema,
  queryComplaintSchema,
} = require('./complaints.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Overall complaints statistical metrics (Admins)
router.get(
  '/analytics/summary',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  ComplaintsController.getSummaryStats
);

// List complaints (Students see own; Admins see all)
router.get(
  '/',
  scopeDepartment,
  validateRequest(queryComplaintSchema, 'query'),
  ComplaintsController.listComplaints
);

// Get single complaint with lifecycle history
router.get('/:id', ComplaintsController.getComplaintById);

// Submit grievance (Students, Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  validateRequest(createComplaintSchema),
  ComplaintsController.createComplaint
);

// Update grievance status, category/priority override, and resolution (Admins)
router.patch(
  '/:id/status',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateComplaintStatusSchema),
  ComplaintsController.updateStatus
);

// Submit post-resolution feedback rating & comments (Submitter student or Super Admin)
router.post(
  '/:id/feedback',
  authorizeRole(ROLES.STUDENT, ROLES.SUPER_ADMIN),
  validateRequest(complaintFeedbackSchema),
  ComplaintsController.submitFeedback
);

module.exports = router;
