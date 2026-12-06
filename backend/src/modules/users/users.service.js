const UsersRepository = require('./users.repository');
const { hashPassword } = require('../../utils/password');
const { getPaginationParams, buildPaginationMeta } = require('../../utils/pagination');
const { NotFoundError, ConflictError, BadRequestError } = require('../../errors/app-error');
const { withTransaction } = require('../../database/transaction');
const AuditService = require('../../services/audit.service');

class UsersService {
  /**
   * List users with pagination and filters
   */
  static async listUsers(queryParams) {
    const { page, limit, offset } = getPaginationParams(queryParams);
    const { role, search, isActive } = queryParams;

    const [users, totalCount] = await Promise.all([
      UsersRepository.listUsers({ limit, offset, role, search, isActive }),
      UsersRepository.countUsers({ role, search, isActive }),
    ]);

    const pagination = buildPaginationMeta(page, limit, totalCount);

    return {
      users,
      pagination,
    };
  }

  /**
   * Get single user by ID
   */
  static async getUserById(id) {
    const user = await UsersRepository.findById(id);
    if (!user) {
      throw new NotFoundError('User');
    }
    return user;
  }

  /**
   * Provision a new user account with initial role assignment
   */
  static async createUser(data, actorId = null, req = null) {
    const existing = await UsersRepository.findByEmail(data.email);
    if (existing) {
      throw new ConflictError(`User with email '${data.email}' already exists.`);
    }

    const passwordHash = await hashPassword(data.password);

    const createdUser = await withTransaction(async (client) => {
      const user = await UsersRepository.createUser(
        {
          email: data.email,
          passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          phoneNumber: data.phoneNumber,
          departmentId: data.departmentId ? Number(data.departmentId) : null,
        },
        client
      );

      const roles = data.roles && data.roles.length > 0 ? data.roles : ['student'];

      for (const roleName of roles) {
        const roleId = await UsersRepository.findRoleIdByName(roleName, client);
        if (!roleId) {
          throw new BadRequestError(`Invalid role specified: ${roleName}`);
        }
        await UsersRepository.assignRole(user.id, roleId, actorId, client);
      }

      await AuditService.log({
        actorId,
        action: 'USER_CREATE',
        entityName: 'users',
        entityId: user.id,
        newValues: { email: user.email, roles },
        req,
        client,
      });

      user.roles = roles;
      return user;
    });

    return createdUser;
  }

  /**
   * Update user profile information or active status
   */
  static async updateUser(id, updateData, actorId = null, req = null) {
    const existing = await UsersRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('User');
    }

    const updatedUser = await UsersRepository.updateUser(id, updateData);

    await AuditService.log({
      actorId,
      action: 'USER_UPDATE',
      entityName: 'users',
      entityId: id,
      oldValues: existing,
      newValues: updatedUser,
      req,
    });

    return updatedUser;
  }

  /**
   * Assign or replace security roles for a user
   */
  static async assignRoles(id, roles, actorId = null, req = null, departmentId = undefined) {
    const existing = await UsersRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('User');
    }

    await withTransaction(async (client) => {
      await UsersRepository.clearUserRoles(id, client);

      for (const roleName of roles) {
        const roleId = await UsersRepository.findRoleIdByName(roleName, client);
        if (!roleId) {
          throw new BadRequestError(`Invalid role specified: ${roleName}`);
        }
        await UsersRepository.assignRole(id, roleId, actorId, client);
      }

      if (departmentId !== undefined) {
        await client.query(
          `UPDATE users SET department_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [id, departmentId ? Number(departmentId) : null]
        );
      }

      await AuditService.log({
        actorId,
        action: 'ROLE_ASSIGNMENT',
        entityName: 'user_roles',
        entityId: id,
        oldValues: { roles: existing.roles },
        newValues: { roles },
        req,
        client,
      });
    });

    return UsersRepository.findById(id);
  }
}

module.exports = UsersService;
