const { AuthorizationError, AuthenticationError } = require('../errors/app-error');
const { ROLES } = require('../constants/roles');

/**
 * Role-Based Access Control (RBAC) Middleware
 * Restricts route access to specific roles. Super Admin has universal access.
 * @param {...string} allowedRoles - List of authorized role names
 */
const authorizeRole = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user || !req.user.roles) {
      throw new AuthenticationError('User authentication context missing.');
    }

    // Super Admin has universal access
    if (req.user.roles.includes(ROLES.SUPER_ADMIN)) {
      return next();
    }

    const hasAllowedRole = allowedRoles.some((role) => req.user.roles.includes(role));

    if (!hasAllowedRole) {
      throw new AuthorizationError(
        `Access denied. Requires one of the following roles: [${allowedRoles.join(', ')}]`
      );
    }

    next();
  };
};

module.exports = authorizeRole;
