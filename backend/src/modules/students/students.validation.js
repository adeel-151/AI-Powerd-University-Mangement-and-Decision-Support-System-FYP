const Joi = require('joi');

const createStudentSchema = Joi.object({
  // User Credentials / Personal Info (either userId of existing user or new user fields)
  userId: Joi.number().integer().positive().optional(),
  firstName: Joi.string().trim().min(2).max(100).when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'Student first name is required',
      'string.empty': 'Student first name cannot be empty',
    }),
  }),
  lastName: Joi.string().trim().min(2).max(100).when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'Student last name is required',
      'string.empty': 'Student last name cannot be empty',
    }),
  }),
  email: Joi.string().trim().email().when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'Valid university or student email is required',
      'string.email': 'Please provide a valid email address',
    }),
  }),
  password: Joi.string().min(8).default('Password123!'),
  phoneNumber: Joi.string()
    .trim()
    .pattern(/^(\+92|0)?3[0-9]{2}-?[0-9]{7}$/)
    .when('userId', {
      is: Joi.exist(),
      then: Joi.optional(),
      otherwise: Joi.required().messages({
        'any.required': 'Student contact phone number is required',
        'string.pattern.base': 'Phone number must be a valid mobile number (e.g., 0300-1234567 or +923001234567)',
      }),
    }),

  // Identity & Guardian Details
  gender: Joi.string().valid('Male', 'Female', 'Other').when('userId', {
    is: Joi.exist(),
    then: Joi.optional().default('Male'),
    otherwise: Joi.required().messages({
      'any.required': 'Gender is required',
      'any.only': 'Gender must be Male, Female, or Other',
    }),
  }),
  dateOfBirth: Joi.date().iso().max('now').when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'Date of birth is required',
      'date.max': 'Date of birth cannot be in the future',
    }),
  }),
  cnic: Joi.string()
    .trim()
    .pattern(/^[0-9]{5}-?[0-9]{7}-?[0-9]{1}$/)
    .when('userId', {
      is: Joi.exist(),
      then: Joi.optional(),
      otherwise: Joi.required().messages({
        'any.required': 'CNIC / B-Form number is required',
        'string.pattern.base': 'CNIC must be 13 digits (e.g. 35201-1234567-1 or 3520112345671)',
      }),
    }),
  fatherName: Joi.string().trim().min(2).max(100).when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'Father / Guardian name is required',
    }),
  }),
  guardianPhone: Joi.string()
    .trim()
    .pattern(/^(\+92|0)?3[0-9]{2}-?[0-9]{7}$/)
    .when('userId', {
      is: Joi.exist(),
      then: Joi.optional(),
      otherwise: Joi.required().messages({
        'any.required': 'Guardian / Emergency contact phone is required',
        'string.pattern.base': 'Guardian phone must be a valid mobile number (e.g., 0300-1234567)',
      }),
    }),
  address: Joi.string().trim().min(5).max(300).when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'Permanent residential address is required',
    }),
  }),
  city: Joi.string().trim().min(2).max(100).when('userId', {
    is: Joi.exist(),
    then: Joi.optional(),
    otherwise: Joi.required().messages({
      'any.required': 'City is required',
    }),
  }),

  // Academic Admission Details (Auto-generated if left blank or omitted)
  rollNumber: Joi.string().trim().max(50).allow('', null).optional(),
  registrationNo: Joi.string().trim().max(50).allow('', null).optional(),
  programId: Joi.number().integer().positive().required().messages({
    'any.required': 'Degree program is required',
    'number.base': 'Degree program must be a valid number',
  }),
  admissionQuota: Joi.string()
    .valid('merit', 'self_finance', 'sports', 'reserved', 'international', 'transfer')
    .default('merit'),
  admissionDate: Joi.date().iso().default(() => new Date().toISOString().split('T')[0]),
  currentSemester: Joi.number().integer().min(1).max(12).default(1).messages({
    'number.min': 'Semester must be between 1 and 12',
    'number.max': 'Semester must be between 1 and 12',
  }),

  // Business Rule:
  // Semester 1: Fresh intake with 0.00 CGPA (cannot fabricate prior university GPA). Requires prior intermediate marks percentage.
  // Semester > 1: Lateral entry / transfer MUST provide valid CGPA (1.00 - 4.00) and previous term GPA.
  cgpa: Joi.number().precision(2).min(0.0).max(4.0).when('currentSemester', {
    is: 1,
    then: Joi.number().default(0.00).max(0.00).messages({
      'number.max': 'First semester students are fresh intake and cannot have a university CGPA (must be 0.00)',
    }),
    otherwise: Joi.number().min(1.0).max(4.0).required().messages({
      'any.required': 'Students enrolling in Semester 2 or higher must have a valid Cumulative CGPA (between 1.00 and 4.00)',
      'number.min': 'Cumulative CGPA for semester 2+ students must be at least 1.00',
      'number.max': 'CGPA cannot exceed 4.00',
    }),
  }),
  previousGpa: Joi.number().precision(2).min(1.0).max(4.0).when('currentSemester', {
    is: 1,
    then: Joi.number().allow(null, 0).optional(),
    otherwise: Joi.when('userId', {
      is: Joi.exist(),
      then: Joi.number().min(1.0).max(4.0).optional().default(3.00),
      otherwise: Joi.number().min(1.0).max(4.0).required().messages({
        'any.required': 'Previous term GPA is required for students enrolling in Semester 2 or higher',
        'number.min': 'Previous GPA must be at least 1.00',
        'number.max': 'Previous GPA cannot exceed 4.00',
      }),
    }),
  }),
  previousDegree: Joi.string().trim().max(100).when('userId', {
    is: Joi.exist(),
    then: Joi.optional().default('HSSC / A-Levels'),
    otherwise: Joi.required().messages({
      'any.required': 'Prior qualification / degree (e.g., FSc Pre-Engineering, ICS, A-Levels, Diploma) is required',
    }),
  }),
  previousMarksPercentage: Joi.number().precision(2).min(40.0).max(100.0).when('currentSemester', {
    is: 1,
    then: Joi.when('userId', {
      is: Joi.exist(),
      then: Joi.number().optional().default(70.0),
      otherwise: Joi.number().required().messages({
        'any.required': 'Prior intermediate / high school marks percentage is required for Semester 1 fresh enrollment',
        'number.min': 'Intermediate percentage must be at least 40.0% for university eligibility',
        'number.max': 'Percentage cannot exceed 100.0%',
      }),
    }),
    otherwise: Joi.number().optional().allow(null),
  }),
  previousInstitution: Joi.string().trim().max(200).allow('', null).optional(),
  status: Joi.string().valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave').default('active'),
});

const updateStudentSchema = Joi.object({
  // User info fields
  firstName: Joi.string().trim().min(2).max(100),
  lastName: Joi.string().trim().min(2).max(100),
  email: Joi.string().trim().email(),
  phoneNumber: Joi.string()
    .trim()
    .pattern(/^(\+92|0)?3[0-9]{2}-?[0-9]{7}$/)
    .allow('', null)
    .messages({
      'string.pattern.base': 'Phone number must be a valid mobile number (e.g., 0300-1234567 or +923001234567)',
    }),
  isActive: Joi.boolean(),

  // Academic & Identification fields
  rollNumber: Joi.string().trim().min(3).max(50),
  registrationNo: Joi.string().trim().min(3).max(50),
  programId: Joi.number().integer().positive(),
  currentSemester: Joi.number().integer().min(1).max(12),
  cgpa: Joi.number().precision(2).min(0.0).max(4.0),
  status: Joi.string().valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave'),
  admissionDate: Joi.date().iso().allow('', null),
  gender: Joi.string().valid('Male', 'Female', 'Other').allow('', null),
  dateOfBirth: Joi.date().iso().max('now').allow('', null),
  cnic: Joi.string().trim().allow('', null),
  fatherName: Joi.string().trim().min(2).max(100).allow('', null),
  guardianPhone: Joi.string().trim().allow('', null),
  address: Joi.string().trim().min(5).max(300).allow('', null),
  city: Joi.string().trim().min(2).max(100).allow('', null),
  admissionQuota: Joi.string().valid('merit', 'self_finance', 'sports', 'reserved', 'international', 'transfer').allow('', null),
  previousDegree: Joi.string().trim().max(100).allow('', null),
  previousMarksPercentage: Joi.number().precision(2).min(40.0).max(100.0).allow('', null),
  previousGpa: Joi.number().precision(2).min(1.0).max(4.0).allow('', null),
  previousInstitution: Joi.string().trim().max(200).allow('', null),
}).min(1).messages({
  'object.min': 'At least one field must be provided for update',
});

const queryStudentSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().allow(''),
  programId: Joi.number().integer().positive(),
  departmentId: Joi.number().integer().positive(),
  semester: Joi.number().integer().min(1).max(12),
  status: Joi.string().valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave'),
});

const bulkValidateSchema = Joi.object({
  rows: Joi.array().items(Joi.object().unknown()).min(1).required().messages({
    'any.required': 'At least one student record row is required for validation',
    'array.min': 'At least one student record row is required for validation',
  }),
});

const bulkImportSchema = Joi.object({
  students: Joi.array().items(Joi.object().unknown()).min(1).required().messages({
    'any.required': 'At least one validated student record is required for bulk import',
    'array.min': 'At least one validated student record is required for bulk import',
  }),
});

const bulkStatusSchema = Joi.object({
  studentIds: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .required()
    .messages({
      'any.required': 'At least one student ID must be selected',
      'array.min': 'At least one student ID must be selected',
    }),
  status: Joi.string()
    .valid('active', 'suspended', 'graduated', 'withdrawn', 'on_leave')
    .required()
    .messages({
      'any.required': 'Target academic status is required',
    }),
});

const bulkAssignSchema = Joi.object({
  studentIds: Joi.array()
    .items(Joi.number().integer().positive())
    .min(1)
    .required()
    .messages({
      'any.required': 'At least one student ID must be selected',
      'array.min': 'At least one student ID must be selected',
    }),
  currentSemester: Joi.number().integer().min(1).max(12),
  programId: Joi.number().integer().positive(),
}).min(2).messages({
  'object.min': 'Specify target semester or degree program to assign',
});

const generateRollSchema = Joi.object({
  programId: Joi.number().integer().positive().optional(),
  departmentId: Joi.number().integer().positive().optional(),
  deptCode: Joi.string().trim().max(10).optional(),
  year: Joi.number().integer().min(2000).max(2100).optional(),
});

module.exports = {
  createStudentSchema,
  updateStudentSchema,
  queryStudentSchema,
  bulkValidateSchema,
  bulkImportSchema,
  bulkStatusSchema,
  bulkAssignSchema,
  generateRollSchema,
};
