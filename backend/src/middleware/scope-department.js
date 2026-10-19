const { AuthorizationError } = require('../errors/app-error');
const { ROLES } = require('../constants/roles');

/**
 * Department Scoping Middleware
 * Enforces department-level data isolation for Department Administrators.
 * Super Admins retain unrestricted university-wide access.
 */
const scopeDepartment = (req, _res, next) => {
  if (!req.user) {
    return next();
  }

  // Super Admin has universal access across all departments
  if (req.user.roles.includes(ROLES.SUPER_ADMIN)) {
    return next();
  }

  // Department Admin isolation boundary
  if (req.user.roles.includes(ROLES.DEPARTMENT_ADMIN)) {
    if (!req.user.departmentId) {
      throw new AuthorizationError(
        'Department administrator account is not linked to any academic department. Contact super admin.'
      );
    }

    // If query parameter requested a different departmentId, deny access
    if (req.query.departmentId && Number(req.query.departmentId) !== Number(req.user.departmentId)) {
      throw new AuthorizationError(
        'Access denied: You are only authorized to view and manage records within your assigned department.'
      );
    }

    // Automatically enforce their department context
    req.query.departmentId = Number(req.user.departmentId);

    // If body contains departmentId, ensure it cannot be set to a different department
    if (req.body && req.body.departmentId) {
      if (Number(req.body.departmentId) !== Number(req.user.departmentId)) {
        throw new AuthorizationError(
          'Access denied: You cannot create or assign records to another academic department.'
        );
      }
    } else if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      req.body.departmentId = Number(req.user.departmentId);
    }
  }

  next();
};

module.exports = scopeDepartment;
