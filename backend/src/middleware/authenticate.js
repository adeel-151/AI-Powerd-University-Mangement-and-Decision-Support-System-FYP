const { verifyAccessToken } = require('../utils/token');
const { AuthenticationError } = require('../errors/app-error');
const { query } = require('../database/pool');
const asyncHandler = require('../utils/async-handler');

/**
 * Authentication Middleware
 * Validates JWT access token, checks user active state, and fetches assigned roles and permissions
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  let token = null;

  // 1. Check Authorization header
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.cookies && req.cookies.access_token) {
    // 2. Fallback to HttpOnly cookie
    token = req.cookies.access_token;
  }

  if (!token) {
    throw new AuthenticationError('Access denied. No authentication token provided.');
  }

  // 3. Verify JWT signature and expiration
  const decoded = verifyAccessToken(token);

  // 4. Verify user exists and is active in PostgreSQL
  const userSql = `
    SELECT id, email, first_name, last_name, is_active, department_id
    FROM users
    WHERE id = $1
  `;
  const userResult = await query(userSql, [decoded.id]);

  if (userResult.rows.length === 0) {
    throw new AuthenticationError('The account belonging to this token no longer exists.');
  }

  const user = userResult.rows[0];

  if (!user.is_active) {
    throw new AuthenticationError('Your account has been deactivated. Contact university administrator.');
  }

  // 5. Query user roles and permissions
  const rolesSql = `
    SELECT r.name
    FROM roles r
    JOIN user_roles ur ON ur.role_id = r.id
    WHERE ur.user_id = $1
  `;
  const rolesResult = await query(rolesSql, [user.id]);
  const roles = rolesResult.rows.map((row) => row.name);

  const permissionsSql = `
    SELECT DISTINCT p.code
    FROM permissions p
    JOIN role_permissions rp ON rp.permission_id = p.id
    JOIN user_roles ur ON ur.role_id = rp.role_id
    WHERE ur.user_id = $1
  `;
  const permissionsResult = await query(permissionsSql, [user.id]);
  const permissions = permissionsResult.rows.map((row) => row.code);

  // 6. Attach authenticated user context with department isolation
  req.user = {
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    departmentId: user.department_id ? Number(user.department_id) : null,
    roles,
    permissions,
  };

  next();
});

module.exports = authenticate;
