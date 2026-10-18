const express = require('express');
const FeesController = require('./fees.controller');
const {
  createInvoiceSchema,
  recordPaymentSchema,
  updateInvoiceSchema,
} = require('./fees.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// Student fees & payment history (Admins + Authorized Student)
router.get(
  '/students/:studentId',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  FeesController.getStudentFees
);

// Create term fee invoice (Admins)
router.post(
  '/invoices',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createInvoiceSchema),
  FeesController.createInvoice
);

// Record fee payment (Admins)
router.post(
  '/payments',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(recordPaymentSchema),
  FeesController.recordPayment
);

// Update/adjust fee invoice (Admins)
router.patch(
  '/invoices/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateInvoiceSchema),
  FeesController.updateInvoice
);

module.exports = router;
