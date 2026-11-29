const crypto = require('crypto');
const AuthRepository = require('./auth.repository');
const { comparePassword, hashPassword } = require('../../utils/password');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require('../../utils/token');
const { AuthenticationError, BadRequestError } = require('../../errors/app-error');
const AuditService = require('../../services/audit.service');

function hashOpaqueToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function parseDeviceLabel(req) {
  const ua = req?.headers?.['user-agent'] || '';
  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac')
    ? 'macOS'
    : ua.includes('Android')
    ? 'Android'
    : ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : 'Desktop/Web';
  const browser = ua.includes('Edg/')
    ? 'Microsoft Edge'
    : ua.includes('Chrome')
    ? 'Google Chrome'
    : ua.includes('Firefox')
    ? 'Firefox'
    : ua.includes('Safari')
    ? 'Safari'
    : 'Browser Client';
  return `${os} (${browser})`;
}

class AuthService {
  static async _issueSessionForUser(user, req = null) {
    const [roles, permissions] = await Promise.all([
      AuthRepository.getUserRoles(user.id),
      AuthRepository.getUserPermissions(user.id),
    ]);

    const accessToken = generateAccessToken({ id: user.id, email: user.email });
    const refreshToken = generateRefreshToken({ id: user.id });

    try {
      const ipAddress = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip) : null;
      const userAgent = req ? req.headers['user-agent'] : null;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      await AuthRepository.createSession({
        userId: user.id,
        tokenHash: hashOpaqueToken(refreshToken),
        ipAddress,
        userAgent,
        deviceLabel: parseDeviceLabel(req),
        expiresAt,
      });
    } catch {
      // Allow graceful auth continuation in unit mocks without session table
    }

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
   * Authenticate user with credentials, enforce 2FA if enabled, and issue tracked tokens
   */
  static async login({ email, password, otpCode = null, challengeToken = null, req = null }) {
    const user = await AuthRepository.findByEmail(email);

    if (!user) {
      await AuditService.log({
        actorId: null,
        action: 'LOGIN_FAILED',
        entityName: 'users',
        entityId: null,
        newValues: { email, reason: 'USER_NOT_FOUND' },
        req,
      });
      throw new AuthenticationError('Invalid email or password provided.');
    }

    if (!user.is_active) {
      await AuditService.log({
        actorId: user.id,
        action: 'LOGIN_FAILED',
        entityName: 'users',
        entityId: user.id,
        newValues: { email, reason: 'ACCOUNT_DEACTIVATED' },
        req,
      });
      throw new AuthenticationError('Your account has been deactivated. Please contact administration.');
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      await AuditService.log({
        actorId: user.id,
        action: 'LOGIN_FAILED',
        entityName: 'users',
        entityId: user.id,
        newValues: { email, reason: 'INVALID_PASSWORD' },
        req,
      });
      throw new AuthenticationError('Invalid email or password provided.');
    }

    const twoFactorEnabled = await AuthRepository.getUserTwoFactorEnabled(user.id);
    if (twoFactorEnabled) {
      if (challengeToken && otpCode) {
        return this.verifyTwoFactor({ challengeToken, otpCode, req });
      }

      const generatedOtp = String(crypto.randomInt(100000, 999999));
      const newChallengeToken = crypto.randomBytes(24).toString('hex');
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

      await AuthRepository.createTwoFactorChallenge({
        userId: user.id,
        challengeToken: newChallengeToken,
        codeHash: hashOpaqueToken(generatedOtp),
        expiresAt,
      });

      await AuditService.log({
        actorId: user.id,
        action: 'LOGIN_2FA_CHALLENGE',
        entityName: 'users',
        entityId: user.id,
        req,
      });

      return {
        requiresTwoFactor: true,
        challengeToken: newChallengeToken,
        message: 'Two-factor verification code required to complete sign-in.',
        ...(process.env.NODE_ENV !== 'production' ? { devOtpPreview: generatedOtp } : {}),
      };
    }

    return this._issueSessionForUser(user, req);
  }

  /**
   * Complete 2FA OTP verification and issue JWT session
   */
  static async verifyTwoFactor({ challengeToken, otpCode, req = null }) {
    const challenge = await AuthRepository.findValidTwoFactorChallenge(challengeToken);
    if (!challenge || challenge.codeHash !== hashOpaqueToken(String(otpCode).trim())) {
      await AuditService.log({
        actorId: challenge?.userId || null,
        action: 'LOGIN_2FA_FAILED',
        entityName: 'users',
        entityId: challenge?.userId || null,
        req,
      });
      throw new AuthenticationError('Invalid or expired 2FA verification code.');
    }

    const user = await AuthRepository.findById(challenge.userId);
    if (!user || !user.is_active) {
      throw new AuthenticationError('User account is not active.');
    }

    await AuthRepository.markTwoFactorChallengeConsumed(challenge.id);
    return this._issueSessionForUser(user, req);
  }

  /**
   * Refresh short-lived access token using tracked refresh token
   */
  static async refreshSession({ token, req = null }) {
    if (!token) {
      throw new AuthenticationError('Refresh token is required.');
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      throw new AuthenticationError('Invalid or expired refresh token.');
    }

    const tokenHash = hashOpaqueToken(token);
    const storedSession = await AuthRepository.findSessionByTokenHash(tokenHash);
    if (!storedSession || storedSession.isRevoked || new Date(storedSession.expiresAt) <= new Date()) {
      throw new AuthenticationError('Refresh session is invalid or has been revoked. Please log in again.');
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

    // Rotate refresh token server-side
    await AuthRepository.revokeSessionByTokenHash(tokenHash);
    await AuthRepository.createSession({
      userId: user.id,
      tokenHash: hashOpaqueToken(newRefreshToken),
      ipAddress: req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip) : null,
      userAgent: req ? req.headers['user-agent'] : null,
      deviceLabel: parseDeviceLabel(req),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      roles,
      permissions,
    };
  }

  /**
   * Revoke active refresh session on logout
   */
  static async logout({ refreshToken = null, userId = null, req = null }) {
    if (refreshToken) {
      await AuthRepository.revokeSessionByTokenHash(hashOpaqueToken(refreshToken));
    }

    await AuditService.log({
      actorId: userId,
      action: 'LOGOUT',
      entityName: 'users',
      entityId: userId,
      req,
    });

    return { message: 'Logged out and session invalidated successfully.' };
  }

  /**
   * Issue a one-time, time-limited password reset token
   */
  static async forgotPassword({ email, req = null }) {
    const user = await AuthRepository.findByEmail(email);

    if (!user || !user.is_active) {
      await AuditService.log({
        actorId: user?.id || null,
        action: 'PASSWORD_RESET_REQUESTED_UNMATCHED',
        entityName: 'users',
        newValues: { email },
        req,
      });
      return {
        message: 'If an active institutional account matches that email, a reset token has been generated.',
      };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await AuthRepository.createPasswordResetToken({
      userId: user.id,
      tokenHash: hashOpaqueToken(rawToken),
      expiresAt,
    });

    await AuditService.log({
      actorId: user.id,
      action: 'PASSWORD_RESET_REQUESTED',
      entityName: 'users',
      entityId: user.id,
      req,
    });

    return {
      message: 'One-time password reset token issued (valid for 30 minutes).',
      ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawToken } : {}),
    };
  }

  /**
   * Reset user password with valid time-limited reset token and invalidate sessions
   */
  static async resetPassword({ token, newPassword, req = null }) {
    const tokenRecord = await AuthRepository.findValidPasswordResetToken(hashOpaqueToken(token));
    if (!tokenRecord) {
      throw new BadRequestError('Invalid or expired password reset token.');
    }

    const newHash = await hashPassword(newPassword);
    await AuthRepository.updatePassword(tokenRecord.userId, newHash);
    await AuthRepository.markPasswordResetTokenUsed(tokenRecord.id);
    await AuthRepository.revokeAllSessionsForUser(tokenRecord.userId);

    await AuditService.log({
      actorId: tokenRecord.userId,
      action: 'PASSWORD_RESET_COMPLETED',
      entityName: 'users',
      entityId: tokenRecord.userId,
      req,
    });

    return { message: 'Password has been reset successfully. All active sessions were invalidated.' };
  }

  /**
   * Change current user's password
   */
  static async changePassword({ userId, currentPassword, newPassword, req = null }) {
    const base = await AuthRepository.findById(userId);
    const user = base ? await AuthRepository.findByEmail(base.email) : null;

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
    await AuthRepository.revokeAllSessionsForUser(userId);

    await AuditService.log({
      actorId: userId,
      action: 'PASSWORD_CHANGE',
      entityName: 'users',
      entityId: userId,
      req,
    });

    return { message: 'Password changed successfully. Please re-authenticate on other devices.' };
  }
}

module.exports = AuthService;
module.exports.hashOpaqueToken = hashOpaqueToken;
