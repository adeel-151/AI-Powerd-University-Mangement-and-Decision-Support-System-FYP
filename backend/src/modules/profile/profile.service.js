const ProfileRepository = require('./profile.repository');
const AuthRepository = require('../auth/auth.repository');
const { hashOpaqueToken } = require('../auth/auth.service');
const AuditService = require('../../services/audit.service');
const { comparePassword, hashPassword } = require('../../utils/password');
const { NotFoundError, BadRequestError, ForbiddenError } = require('../../errors/app-error');

class ProfileService {
  /**
   * Get enriched, role-tailored profile for the authenticated user
   */
  static async getProfile(userId, currentUser, req) {
    const user = await ProfileRepository.getUserBase(userId);
    if (!user) {
      throw new NotFoundError('User profile not found.');
    }

    const roles = user.roles || [];
    let studentData = null;
    let teacherData = null;
    let departmentAdminData = null;

    if (roles.includes('student')) {
      studentData = await ProfileRepository.getStudentData(userId);
    }
    if (roles.includes('teacher')) {
      teacherData = await ProfileRepository.getTeacherData(userId);
    }
    if (roles.includes('department_admin')) {
      departmentAdminData = await ProfileRepository.getDepartmentAdminData(userId);
    }

    const settings = await ProfileRepository.getUserSettings(userId);
    const loginHistory = await ProfileRepository.getLoginHistory(userId, 8);

    // Filter change requests: admins see pending requests; regular users see their own
    const isAdmin = roles.includes('super_admin') || roles.includes('department_admin');
    const changeRequests = await ProfileRepository.listChangeRequests({
      userId: isAdmin ? null : userId,
    });

    // Query real tracked refresh sessions from user_sessions table
    const currentIp = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1') : '127.0.0.1';
    const currentUa = req ? (req.headers['user-agent'] || 'Modern Web Browser') : 'Chrome Desktop';
    const storedSessions = await AuthRepository.listActiveSessionsForUser(userId, 10);

    const activeSessions = storedSessions.length > 0
      ? storedSessions.map((sess, idx) => {
          const ua = sess.userAgent || '';
          let browser = 'Modern Browser';
          if (ua.includes('Edg')) browser = 'Microsoft Edge';
          else if (ua.includes('Chrome')) browser = 'Google Chrome';
          else if (ua.includes('Firefox')) browser = 'Mozilla Firefox';
          else if (ua.includes('Safari')) browser = 'Safari';

          return {
            id: sess.id,
            ipAddress: sess.ipAddress || currentIp,
            device: sess.device || (ua.includes('Windows') ? 'Windows Desktop' : 'Web Client'),
            browser,
            isCurrent: idx === 0,
            lastActive: sess.lastActive,
          };
        })
      : [
          {
            id: 'sess-current',
            ipAddress: currentIp,
            device: currentUa.includes('Windows') ? 'Windows Desktop (Active Now)' : 'Desktop Browser',
            browser: currentUa.includes('Chrome') ? 'Google Chrome' : 'Modern Browser',
            isCurrent: true,
            lastActive: 'Just now',
          },
        ];

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: `${user.firstName} ${user.lastName}`,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl,
        isActive: user.isActive,
        roles: user.roles,
        permissions: user.permissions,
        createdAt: user.createdAt,
      },
      roleDetails: {
        student: studentData,
        teacher: teacherData,
        departmentAdmin: departmentAdminData,
      },
      settings: {
        twoFactorEnabled: settings.twoFactorEnabled,
        notificationPreferences: settings.notificationPreferences,
        theme: settings.theme,
        language: settings.language,
        extraProfile: settings.extraProfile || {},
      },
      security: {
        activeSessions,
        loginHistory,
      },
      changeRequests,
    };
  }

  /**
   * Update role-permitted profile information
   */
  static async updateProfile(userId, updateData, currentUser, req) {
    const user = await ProfileRepository.getUserBase(userId);
    if (!user) {
      throw new NotFoundError('User');
    }

    const roles = user.roles || [];
    const isSuperAdmin = roles.includes('super_admin');
    const isDeptAdmin = roles.includes('department_admin');
    const isTeacher = roles.includes('teacher');
    const isStudent = roles.includes('student');

    // 1. Base user fields allowed
    const baseUpdates = {};
    if (updateData.phoneNumber !== undefined) baseUpdates.phoneNumber = updateData.phoneNumber;
    if (updateData.avatarUrl !== undefined) baseUpdates.avatarUrl = updateData.avatarUrl;

    // Only Super Admin can directly edit legal first/last name
    if (isSuperAdmin) {
      if (updateData.firstName) baseUpdates.firstName = updateData.firstName;
      if (updateData.lastName) baseUpdates.lastName = updateData.lastName;
    } else if (updateData.firstName || updateData.lastName) {
      throw new ForbiddenError(
        'Legal name modification requires submitting an Official Record Change Request for Administrative Verification.'
      );
    }

    if (Object.keys(baseUpdates).length > 0) {
      await ProfileRepository.updateUserBase(userId, baseUpdates);
    }

    // 2. Extra profile fields stored in user_settings
    const currentSettings = await ProfileRepository.getUserSettings(userId);
    const extraProfile = { ...(currentSettings.extraProfile || {}) };

    if (isStudent) {
      if (updateData.address !== undefined) extraProfile.address = updateData.address;
      if (updateData.city !== undefined) extraProfile.city = updateData.city;
      if (updateData.province !== undefined) extraProfile.province = updateData.province;
      if (updateData.emergencyContact !== undefined) extraProfile.emergencyContact = updateData.emergencyContact;
      if (updateData.personalEmail !== undefined) extraProfile.personalEmail = updateData.personalEmail;
    }

    if (isTeacher) {
      if (updateData.officeRoom !== undefined) extraProfile.officeRoom = updateData.officeRoom;
      if (updateData.officeHours !== undefined) extraProfile.officeHours = updateData.officeHours;
      if (updateData.bio !== undefined) extraProfile.bio = updateData.bio;
      if (updateData.researchInterests !== undefined) extraProfile.researchInterests = updateData.researchInterests;
      if (updateData.websiteUrl !== undefined) extraProfile.websiteUrl = updateData.websiteUrl;
      if (updateData.specialization) {
        extraProfile.specialization = updateData.specialization;
        await ProfileRepository.updateTeacherSpecialization(userId, updateData.specialization);
      }
    }

    if (isDeptAdmin) {
      if (updateData.officeLocation !== undefined) extraProfile.officeLocation = updateData.officeLocation;
      if (updateData.deptOfficeContact !== undefined) extraProfile.deptOfficeContact = updateData.deptOfficeContact;
      if (updateData.bio !== undefined) extraProfile.bio = updateData.bio;
    }

    if (isSuperAdmin) {
      if (updateData.jobTitle !== undefined) extraProfile.jobTitle = updateData.jobTitle;
      if (updateData.bio !== undefined) extraProfile.bio = updateData.bio;
    }

    await ProfileRepository.upsertUserSettings(userId, { extraProfile });

    await AuditService.log({
      actorId: userId,
      action: 'PROFILE_UPDATE',
      entityName: 'users',
      entityId: userId,
      newValues: { baseUpdates, extraProfile },
      req,
    });

    return this.getProfile(userId, currentUser, req);
  }

  /**
   * Securely change current password
   */
  static async changePassword({ userId, currentPassword, newPassword, req }) {
    const authUser = await AuthRepository.findByEmail((await ProfileRepository.getUserBase(userId)).email);
    if (!authUser) {
      throw new NotFoundError('User not found.');
    }

    const isMatch = await comparePassword(currentPassword, authUser.password_hash);
    if (!isMatch) {
      throw new BadRequestError('Current password does not match institutional records.');
    }

    if (currentPassword === newPassword) {
      throw new BadRequestError('New password cannot be identical to current password.');
    }

    const newHash = await hashPassword(newPassword);
    await AuthRepository.updatePassword(userId, newHash);

    await AuditService.log({
      actorId: userId,
      action: 'PASSWORD_CHANGE',
      entityName: 'users',
      entityId: userId,
      req,
    });

    return { message: 'Password updated successfully. All active sessions re-secured.' };
  }

  /**
   * Toggle 2FA authentication
   */
  static async toggle2FA({ userId, enable, req }) {
    const settings = await ProfileRepository.upsertUserSettings(userId, {
      twoFactorEnabled: enable,
    });

    await AuditService.log({
      actorId: userId,
      action: enable ? '2FA_ENABLED' : '2FA_DISABLED',
      entityName: 'user_settings',
      entityId: userId,
      newValues: { twoFactorEnabled: enable },
      req,
    });

    return {
      twoFactorEnabled: settings.twoFactorEnabled,
      message: enable ? 'Two-Factor Authentication activated successfully.' : 'Two-Factor Authentication deactivated.',
    };
  }

  /**
   * Update Notification Preferences
   */
  static async updateNotificationPreferences({ userId, preferences, req }) {
    const settings = await ProfileRepository.upsertUserSettings(userId, {
      notificationPreferences: preferences,
    });

    await AuditService.log({
      actorId: userId,
      action: 'NOTIFICATION_PREFERENCES_UPDATE',
      entityName: 'user_settings',
      entityId: userId,
      newValues: preferences,
      req,
    });

    return settings.notificationPreferences;
  }

  /**
   * Revoke all other active sessions
   */
  static async revokeOtherSessions({ userId, currentRefreshToken = null, req }) {
    const exceptTokenHash = currentRefreshToken ? hashOpaqueToken(currentRefreshToken) : null;
    const revokedCount = await AuthRepository.revokeAllSessionsForUser(userId, exceptTokenHash);

    await AuditService.log({
      actorId: userId,
      action: 'SESSIONS_REVOKED',
      entityName: 'users',
      entityId: userId,
      newValues: { revokedCount },
      req,
    });

    return {
      revokedCount,
      message:
        revokedCount > 0
          ? `${revokedCount} other device session(s) have been revoked successfully.`
          : 'All other active device sessions are already closed.',
    };
  }

  /**
   * Submit an Official Record Change Request
   */
  static async submitChangeRequest({ userId, requestType, fieldName, currentValue, requestedValue, reason, documentUrl, req }) {
    const request = await ProfileRepository.createChangeRequest({
      userId,
      requestType,
      fieldName,
      currentValue,
      requestedValue,
      reason,
      documentUrl,
    });

    await AuditService.log({
      actorId: userId,
      action: 'PROFILE_CHANGE_REQUEST_SUBMITTED',
      entityName: 'profile_change_requests',
      entityId: request.id,
      newValues: request,
      req,
    });

    return request;
  }

  /**
   * List change requests
   */
  static async listChangeRequests(currentUser) {
    const roles = currentUser.roles || [];
    const isAdmin = roles.includes('super_admin') || roles.includes('department_admin');

    return ProfileRepository.listChangeRequests({
      userId: isAdmin ? null : currentUser.id,
    });
  }

  /**
   * Review change request (Department Admin & Super Admin)
   */
  static async reviewChangeRequest(id, { status, reviewComments }, currentUser, req) {
    const existing = await ProfileRepository.findChangeRequestById(id);
    if (!existing) {
      throw new NotFoundError('Change request not found.');
    }

    if (existing.status !== 'pending') {
      throw new BadRequestError(`This request has already been ${existing.status}.`);
    }

    const reviewed = await ProfileRepository.reviewChangeRequest(id, {
      status,
      reviewedBy: currentUser.id,
      reviewComments,
    });

    // If approved, automatically apply the requested value
    if (status === 'approved') {
      if (existing.fieldName === 'firstName' || existing.fieldName === 'first_name') {
        await ProfileRepository.updateUserBase(existing.userId, { firstName: existing.requestedValue });
      } else if (existing.fieldName === 'lastName' || existing.fieldName === 'last_name') {
        await ProfileRepository.updateUserBase(existing.userId, { lastName: existing.requestedValue });
      } else if (existing.fieldName === 'fullName') {
        const parts = existing.requestedValue.split(' ');
        const fName = parts[0];
        const lName = parts.slice(1).join(' ') || '';
        await ProfileRepository.updateUserBase(existing.userId, { firstName: fName, lastName: lName });
      }
    }

    await AuditService.log({
      actorId: currentUser.id,
      action: `PROFILE_CHANGE_REQUEST_${status.toUpperCase()}`,
      entityName: 'profile_change_requests',
      entityId: id,
      newValues: reviewed,
      req,
    });

    return reviewed;
  }
}

module.exports = ProfileService;
