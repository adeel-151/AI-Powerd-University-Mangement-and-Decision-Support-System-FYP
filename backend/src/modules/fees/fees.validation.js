const Joi = require('joi');

const createInvoiceSchema = Joi.object({
  studentId: Joi.number().integer().positive().required().messages({
    'any.required': 'Student ID is required',
  }),
  sessionId: Joi.number().integer().positive().required().messages({
    'any.required': 'Academic Session ID is required',
  }),
  totalAmount: Joi.number().precision(2).positive().required().messages({
    'any.required': 'Total tuition/fee amount is required',
  }),
  scholarshipAmount: Joi.number().precision(2).min(0).default(0),
  issueDate: Joi.date().iso().default(() => new Date().toISOString().split('T')[0]),
  dueDate: Joi.date().iso().required().messages({
    'any.required': 'Fee due date is required',
  }),
});

const recordPaymentSchema = Joi.object({
  invoiceId: Joi.number().integer().positive().required().messages({
    'any.required': 'Invoice ID is required',
  }),
  amount: Joi.number().precision(2).positive().required().messages({
    'any.required': 'Payment amount is required and must be greater than zero',
  }),
  paymentMethod: Joi.string()
    .valid(
      'bank_challan',
      'cash',
      'online_banking',
      'debit_card',
      'cheque',
      '1link',
      'easypaisa',
      'jazzcash',
      'raast',
      'bank_transfer'
    )
    .required()
    .messages({
      'any.required': 'Payment method is required',
    }),
  transactionReference: Joi.string().trim().max(64).allow('', null).optional(),
  receiptNumber: Joi.string().trim().max(64).allow('', null).optional(),
  paymentDate: Joi.date().iso().default(() => new Date().toISOString().split('T')[0]),
});

const updateInvoiceSchema = Joi.object({
  scholarshipAmount: Joi.number().precision(2).min(0),
  dueDate: Joi.date().iso(),
  status: Joi.string().valid('paid', 'unpaid', 'partial', 'waived', 'cancelled'),
}).min(1).messages({
  'object.min': 'At least one field must be provided for fee invoice update',
});

module.exports = {
  createInvoiceSchema,
  recordPaymentSchema,
  updateInvoiceSchema,
};
