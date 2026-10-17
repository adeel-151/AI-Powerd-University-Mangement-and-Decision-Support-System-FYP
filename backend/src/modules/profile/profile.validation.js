const Joi = require('joi');

const updateProfileSchema = Joi.object({
  // Basic info (Super Admin editable; others can edit avatar/phone)
  firstName: Joi.string().trim().max(100),
  lastName: Joi.string().trim().max(100),
  phoneNumber: Joi.string().trim().max(30).allow(null, ''),
  avatarUrl: Joi.string().uri().allow(null, ''),

  // Student specific extra editable fields
  address: Joi.string().trim().max(255).allow(null, ''),
  city: Joi.string().trim().max(100).allow(null, ''),
  province: Joi.string().trim().max(100).allow(null, ''),
  emergencyContact: Joi.string().trim().max(30).allow(null, ''),
  personalEmail: Joi.string().email().allow(null, ''),

  // Teacher specific extra editable fields
  officeRoom: Joi.string().trim().max(50).allow(null, ''),
  officeHours: Joi.string().trim().max(100).allow(null, ''),
  bio: Joi.string().trim().max(1000).allow(null, ''),
  specialization: Joi.string().trim().max(200).allow(null, ''),
  researchInterests: Joi.string().trim().max(500).allow(null, ''),
  websiteUrl: Joi.string().uri().allow(null, ''),

  // Department Admin specific extra editable fields
  officeLocation: Joi.string().trim().max(100).allow(null, ''),
  deptOfficeContact: Joi.string().trim().max(50).allow(null, ''),

  // Super Admin specific extra editable fields
  jobTitle: Joi.string().trim().max(100).allow(null, ''),
}).min(1);

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).max(128).required(),
});

const toggle2FASchema = Joi.object({
  enable: Joi.boolean().required(),
});

const notificationPreferencesSchema = Joi.object({
  email: Joi.boolean().default(true),
  inApp: Joi.boolean().default(true),
  academicAlerts: Joi.boolean().default(true),
  securityAlerts: Joi.boolean().default(true),
});

const submitChangeRequestSchema = Joi.object({
  requestType: Joi.string().valid('NAME_CHANGE', 'DOB_CORRECTION', 'GUARDIAN_NAME', 'QUALIFICATION_UPDATE', 'OTHER').required(),
  fieldName: Joi.string().required(),
  currentValue: Joi.string().allow('', null),
  requestedValue: Joi.string().required(),
  reason: Joi.string().min(5).max(500).required(),
  documentUrl: Joi.string().uri().allow('', null),
});

const reviewChangeRequestSchema = Joi.object({
  status: Joi.string().valid('approved', 'rejected').required(),
  reviewComments: Joi.string().max(500).allow('', null),
});

module.exports = {
  updateProfileSchema,
  changePasswordSchema,
  toggle2FASchema,
  notificationPreferencesSchema,
  submitChangeRequestSchema,
  reviewChangeRequestSchema,
};
