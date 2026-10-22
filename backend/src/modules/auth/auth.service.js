const AuthRepository = require('./auth.repository');
const { comparePassword, hashPassword } = require('../../utils/password');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../../utils/token');
const { AuthenticationError, BadRequestError } = require('../../errors/app-error');
const AuditService = require('../../services/audit.service');

class AuthService {
  /**
   * Authenticate user with credentials and issue tokens
   */
  static async login({ email, password, req = null }) {
    const user = await AuthRepository.findByEmail(email);

    if (!user) {
      throw new AuthenticationError('Invalid email or password provided.');
    }

    if (!user.is_active) {
      throw new AuthenticationError('Your account has been deactivated. Please contact administration.');
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      throw new AuthenticationError('Invalid email or password provided.');
    }

    const [roles, permissions] = await Promise.all([
      AuthRepository.getUserRoles(user.id),
      AuthRepository.getUserPermissions(user.id),
    ]);

    const tokenPayload = {
      id: user.id,
      email: user.email,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken({ id: user.id });

    // Log security audit
    await AuditService.log({
      actorId: user.id,
      action: 'LOGIN',
      entityName: 'users',
      entityId: user.id,
      req,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phoneNumber: user.phone_number,
        avatarUrl: user.avatar_url,
        departmentId: user.department_id ? Number(user.department_id) : null,
        departmentName: user.department_name || null,
        departmentCode: user.department_code || null,
        roles,
        permissions,
      },
      accessToken,
      refreshToken,
    };
  }

  /**
   * Refresh short-lived access token using long-lived refresh token
   */
  static async refreshSession({ token }) {
    if (!token) {
      throw new AuthenticationError('Refresh token is required.');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token.');
    }

    const user = await AuthRepository.findById(decoded.id);
    if (!user || !user.is_active) {
      throw new AuthenticationError('User session is no longer active.');
    }

    const [roles, permissions] = await Promise.all([
      AuthRepository.getUserRoles(user.id),
      AuthRepository.getUserPermissions(user.id),
    ]);

    const newAccessToken = generateAccessToken({
      id: user.id,
      email: user.email,
    });

    const newRefreshToken = generateRefreshToken({ id: user.id });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      roles,
      permissions,
    };
  }

  /**
   * Change current user's password
   */
  static async changePassword({ userId, currentPassword, newPassword, req = null }) {
    const user = await AuthRepository.findByEmail((await AuthRepository.findById(userId)).email);

    if (!user) {
      throw new AuthenticationError('User account not found.');
    }

    const isMatch = await comparePassword(currentPassword, user.password_hash);
    if (!isMatch) {
      throw new BadRequestError('Current password does not match.');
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

    return { message: 'Password changed successfully.' };
  }
}

module.exports = AuthService;
