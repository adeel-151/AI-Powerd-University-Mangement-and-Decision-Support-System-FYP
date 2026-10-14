/**
 * User roles in the system
 */
const ROLES = {
  SUPER_ADMIN: 'super_admin',
  DEPARTMENT_ADMIN: 'department_admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
};

const ROLE_HIERARCHY = [
  ROLES.SUPER_ADMIN,
  ROLES.DEPARTMENT_ADMIN,
  ROLES.TEACHER,
  ROLES.STUDENT,
];

module.exports = { ROLES, ROLE_HIERARCHY };
