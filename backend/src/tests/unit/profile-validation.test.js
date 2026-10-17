const {
  updateProfileSchema,
  changePasswordSchema,
  toggle2FASchema,
  notificationPreferencesSchema,
  submitChangeRequestSchema,
  reviewChangeRequestSchema,
} = require('../../modules/profile/profile.validation');

describe('Profile Module Validation Test Suite', () => {
  describe('updateProfileSchema', () => {
    it('should validate valid personal information updates', () => {
      const payload = {
        phoneNumber: '+92 300 1234567',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
        personalEmail: 'student.personal@example.com',
        address: '123 University Road, Sector F-8',
        city: 'Islamabad',
        province: 'Islamabad Capital Territory',
        emergencyContact: '+92 321 7654321',
        bio: 'Computer Science senior researcher',
        officeRoom: 'Academic Block B, Room 304',
        officeHours: 'Mon/Wed 2-4 PM',
        specialization: 'Artificial Intelligence & Distributed Systems',
        researchInterests: 'Federated Learning, Agentic Workflows',
        websiteUrl: 'https://adeel.dev',
      };
      const { error, value } = updateProfileSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.phoneNumber).toBe('+92 300 1234567');
      expect(value.city).toBe('Islamabad');
    });

    it('should reject invalid website URL', () => {
      const payload = { websiteUrl: 'invalid-url-string' };
      const { error } = updateProfileSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should reject invalid email format', () => {
      const payload = { personalEmail: 'not-an-email' };
      const { error } = updateProfileSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('changePasswordSchema', () => {
    it('should validate correct password change request', () => {
      const payload = {
        currentPassword: 'OldPassword123!',
        newPassword: 'NewSecurePassword456!',
      };
      const { error } = changePasswordSchema.validate(payload);
      expect(error).toBeUndefined();
    });

    it('should reject missing currentPassword', () => {
      const payload = {
        newPassword: 'NewSecurePassword456!',
      };
      const { error } = changePasswordSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should reject short passwords', () => {
      const payload = {
        currentPassword: 'OldPassword123!',
        newPassword: 'short',
      };
      const { error } = changePasswordSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('toggle2FASchema', () => {
    it('should validate enabling 2FA', () => {
      const payload = { enable: true };
      const { error, value } = toggle2FASchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.enable).toBe(true);
    });

    it('should reject non-boolean 2FA input', () => {
      const payload = { enable: 'yes' };
      const { error } = toggle2FASchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('notificationPreferencesSchema', () => {
    it('should validate complete notification toggles', () => {
      const payload = {
        email: true,
        inApp: false,
        academicAlerts: true,
        securityAlerts: true,
      };
      const { error, value } = notificationPreferencesSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.email).toBe(true);
      expect(value.academicAlerts).toBe(true);
    });
  });

  describe('submitChangeRequestSchema', () => {
    it('should validate valid official change request', () => {
      const payload = {
        requestType: 'NAME_CHANGE',
        fieldName: 'full_name',
        currentValue: 'Adeel Khan',
        requestedValue: 'Muhammad Adeel Khan',
        reason: 'Official correction as per CNIC and Matric certificate',
        documentUrl: 'https://storage.university.edu/docs/cnic_verified.pdf',
      };
      const { error, value } = submitChangeRequestSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.fieldName).toBe('full_name');
    });

    it('should reject unsupported request type', () => {
      const payload = {
        requestType: 'INVALID_TYPE',
        fieldName: 'full_name',
        requestedValue: 'New Name',
        reason: 'Reason for change',
      };
      const { error } = submitChangeRequestSchema.validate(payload);
      expect(error).toBeDefined();
    });

    it('should reject short reasons', () => {
      const payload = {
        requestType: 'NAME_CHANGE',
        fieldName: 'full_name',
        requestedValue: 'New Name',
        reason: 'Fix',
      };
      const { error } = submitChangeRequestSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });

  describe('reviewChangeRequestSchema', () => {
    it('should validate approval review', () => {
      const payload = {
        status: 'approved',
        reviewComments: 'Verified against national identity card and board certificate.',
      };
      const { error, value } = reviewChangeRequestSchema.validate(payload);
      expect(error).toBeUndefined();
      expect(value.status).toBe('approved');
    });

    it('should reject invalid status', () => {
      const payload = {
        status: 'PENDING',
      };
      const { error } = reviewChangeRequestSchema.validate(payload);
      expect(error).toBeDefined();
    });
  });
});
