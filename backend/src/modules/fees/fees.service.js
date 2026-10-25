const FeesRepository = require('./fees.repository');
const StudentsRepository = require('../students/students.repository');
const AuditService = require('../../services/audit.service');
const { withTransaction } = require('../../database/transaction');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class FeesService {
  static async getMyFees(currentUser) {
    const student = await StudentsRepository.findByUserId(currentUser.id);
    if (!student) {
      throw new NotFoundError('No student academic profile linked to your user account.');
    }
    return this.getStudentFees(student.id, currentUser);
  }

  static async getStudentFees(studentId, currentUser) {
    const student = await StudentsRepository.findById(studentId);
    if (!student) {
      throw new NotFoundError(`Student with ID ${studentId} not found.`);
    }

    // Role check: Student can only view their own fee records
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(student.userId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to view your own fee records.');
      }
    }

    const [summary, invoices] = await Promise.all([
      FeesRepository.getStudentFeeSummary(studentId),
      FeesRepository.getStudentInvoices(studentId),
    ]);

    const isOverdue = invoices.some(
      (inv) => Number(inv.balanceAmount) > 0 && new Date(inv.dueDate) < new Date()
    );
    const hasDeficit = Number(summary.totalBalance) > 0;
    const financialClearance = {
      isCleared: !isOverdue,
      status: !hasDeficit
        ? 'Fully Cleared'
        : isOverdue
        ? 'Deficit Hold'
        : 'Grace Period',
      holdPlaced: isOverdue,
      remarks: !hasDeficit
        ? 'All semester dues are fully settled. Account in good standing.'
        : isOverdue
        ? 'Outstanding fee payment is overdue. Financial hold active on registration & examination admit cards.'
        : 'Semester fee voucher issued. Payment due before due date.',
    };

    return {
      student: {
        id: student.id,
        rollNumber: student.rollNumber,
        fullName: student.fullName,
        programName: student.programName,
        currentSemester: student.currentSemester,
      },
      summary: {
        ...summary,
        financialClearance,
      },
      invoices,
    };
  }

  static async createInvoice(data, currentUser, req) {
    const student = await StudentsRepository.findById(data.studentId);
    if (!student) {
      throw new NotFoundError(`Student with ID ${data.studentId} not found.`);
    }

    const totalAmount = Number(data.totalAmount);
    const scholarshipAmount = Number(data.scholarshipAmount) || 0;
    if (scholarshipAmount > totalAmount) {
      throw new ValidationError('Scholarship / discount cannot exceed total fee amount.');
    }

    const payableAmount = Math.max(0, totalAmount - scholarshipAmount);
    const balanceAmount = payableAmount;

    // Generate unique invoice number: INV-2026-XXXXX
    const invoiceNumber = `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    const createdInvoice = await FeesRepository.createInvoice({
      studentId: data.studentId,
      sessionId: data.sessionId,
      invoiceNumber,
      issueDate: data.issueDate || new Date().toISOString().split('T')[0],
      dueDate: data.dueDate,
      totalAmount,
      scholarshipAmount,
      payableAmount,
      balanceAmount,
      currency: 'PKR',
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'FEE_INVOICE_CREATE',
      resource: 'fee_invoices',
      resourceId: createdInvoice.id,
      details: {
        invoiceNumber: createdInvoice.invoiceNumber,
        studentId: data.studentId,
        payableAmount,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return createdInvoice;
  }

  static async recordPayment(data, currentUser, req) {
    const invoice = await FeesRepository.findInvoiceById(data.invoiceId);
    if (!invoice) {
      throw new NotFoundError(`Fee invoice with ID ${data.invoiceId} not found.`);
    }

    // Role check: If caller is a student, verify invoice belongs to their student profile
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (!student || String(student.id) !== String(invoice.studentId)) {
        throw new AuthorizationError('You are only authorized to make payments towards your own fee invoices.');
      }
    }

    const amount = Number(data.amount);
    const currentBalance = Number(invoice.balanceAmount);

    if (currentBalance <= 0) {
      throw new ValidationError(`This invoice is already fully settled (Paid).`);
    }

    if (amount > currentBalance) {
      throw new ValidationError(
        `Payment amount (PKR ${amount.toLocaleString()}) cannot exceed the outstanding balance (PKR ${currentBalance.toLocaleString()}).`
      );
    }

    const receiptNumber = data.receiptNumber || `RCT-${Date.now().toString().slice(-8)}`;
    const transactionReference =
      data.transactionReference || `TXN-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;

    const result = await withTransaction(async (client) => {
      return FeesRepository.recordPayment(
        {
          invoiceId: data.invoiceId,
          amount,
          paymentMethod: data.paymentMethod,
          transactionReference,
          receiptNumber,
          paymentDate: data.paymentDate || new Date().toISOString().split('T')[0],
        },
        client
      );
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'FEE_PAYMENT_RECORD',
      resource: 'fee_payments',
      resourceId: result.payment.id,
      details: {
        invoiceId: data.invoiceId,
        receiptNumber,
        amount,
        paymentMethod: data.paymentMethod,
        remainingBalance: result.invoice.balanceAmount,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return result;
  }

  static async updateInvoice(invoiceId, data, currentUser, req) {
    const invoice = await FeesRepository.findInvoiceById(invoiceId);
    if (!invoice) {
      throw new NotFoundError(`Fee invoice with ID ${invoiceId} not found.`);
    }

    if (data.scholarshipAmount !== undefined) {
      const scholarship = Number(data.scholarshipAmount);
      const total = Number(invoice.totalAmount);
      if (scholarship > total) {
        throw new ValidationError('Scholarship cannot exceed total invoice fee amount.');
      }
    }

    const updated = await FeesRepository.updateInvoice(invoiceId, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'FEE_INVOICE_UPDATE',
      resource: 'fee_invoices',
      resourceId: invoiceId,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }
}

module.exports = FeesService;
