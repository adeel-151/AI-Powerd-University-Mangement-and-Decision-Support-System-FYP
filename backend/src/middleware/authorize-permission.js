const { AuthorizationError, AuthenticationError } = require('../errors/app-error');
const { ROLES } = require('../constants/roles');

/**
 * Fine-Grained Permission Middleware
 * Checks if user possesses the required granular capability
 * @param {...string} requiredPermissions - Permissions needed (all required)
 */
const authorizePermission = (...requiredPermissions) => {
  return (req, _res, next) => {
    if (!req.user || !req.user.permissions) {
      throw new AuthenticationError('User authentication context missing.');
    }

    // Super Admin has universal capability
    if (req.user.roles && req.user.roles.includes(ROLES.SUPER_ADMIN)) {
      return next();
    }

    const hasAllPermissions = requiredPermissions.every((perm) =>
      req.user.permissions.includes(perm)
    );

    if (!hasAllPermissions) {
      throw new AuthorizationError(
        `Access denied. Requires permissions: [${requiredPermissions.join(', ')}]`
      );
    }

    next();
  };
};

module.exports = authorizePermission;
