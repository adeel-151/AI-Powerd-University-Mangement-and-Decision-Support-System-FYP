const express = require('express');
const StudentsController = require('./students.controller');
const FeesController = require('../fees/fees.controller');
const {
  createStudentSchema,
  updateStudentSchema,
  queryStudentSchema,
  bulkValidateSchema,
  bulkImportSchema,
  bulkStatusSchema,
  bulkAssignSchema,
  generateRollSchema,
} = require('./students.validation');
const {
  createInvoiceSchema,
  recordPaymentSchema,
  updateInvoiceSchema,
} = require('../fees/fees.validation');
const authenticate = require('../../middleware/authenticate');
const authorizeRole = require('../../middleware/authorize-role');
const validateRequest = require('../../middleware/validate-request');
const scopeDepartment = require('../../middleware/scope-department');
const { ROLES } = require('../../constants/roles');

const router = express.Router();

router.use(authenticate);

// List students (Admins, Teachers) - scoped by department if department admin
router.get(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.TEACHER),
  scopeDepartment,
  validateRequest(queryStudentSchema, 'query'),
  StudentsController.listStudents
);

// Self profile for authenticated student
router.get('/me', StudentsController.getCurrentStudent);

// Bulk Operations (Admins)
router.post(
  '/bulk-validate',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(bulkValidateSchema),
  StudentsController.validateBulk
);

router.post(
  '/bulk-import',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(bulkImportSchema),
  StudentsController.importBulk
);

router.patch(
  '/bulk-status',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(bulkStatusSchema),
  StudentsController.bulkUpdateStatus
);

router.patch(
  '/bulk-assign',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(bulkAssignSchema),
  StudentsController.bulkAssign
);

// Auto-generate next department sequential roll number (Admins)
router.get(
  '/generate-roll-number',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(generateRollSchema, 'query'),
  StudentsController.generateRollNumber
);

// Student academic summary & transcript preview
router.get('/:id/academic-summary', StudentsController.getAcademicSummary);

// Get student by ID
router.get('/:id', StudentsController.getStudentById);

// Create student profile (Admins)
router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(createStudentSchema),
  StudentsController.createStudent
);

// Update student profile (Admins)
router.put(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  scopeDepartment,
  validateRequest(updateStudentSchema),
  StudentsController.updateStudent
);

// Student Fee Management (Admins & Self Student)
router.get(
  '/:id/fees',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  FeesController.getStudentFees
);

router.post(
  '/:id/fees/invoices',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(createInvoiceSchema),
  FeesController.createInvoice
);

router.post(
  '/:id/fees/payments',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN, ROLES.STUDENT),
  validateRequest(recordPaymentSchema),
  FeesController.recordPayment
);

router.patch(
  '/:id/fees/invoices/:invoiceId',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest(updateInvoiceSchema),
  FeesController.updateInvoice
);

module.exports = router;
