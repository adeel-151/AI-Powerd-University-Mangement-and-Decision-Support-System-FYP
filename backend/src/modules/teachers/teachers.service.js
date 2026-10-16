const TeachersRepository = require('./teachers.repository');
const DepartmentsRepository = require('../university/departments/departments.repository');
const UsersRepository = require('../users/users.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError, ConflictError, AuthorizationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class TeachersService {
  static async listTeachers(query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [teachers, total] = await Promise.all([
      TeachersRepository.listAll({
        limit,
        offset,
        departmentId: query.departmentId,
        designation: query.designation,
        status: query.status,
        search: query.search,
      }),
      TeachersRepository.countAll({
        departmentId: query.departmentId,
        designation: query.designation,
        status: query.status,
        search: query.search,
      }),
    ]);

    return {
      teachers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getTeacherById(id) {
    const teacher = await TeachersRepository.findById(id);
    if (!teacher) {
      throw new NotFoundError(`Teacher profile with ID ${id} not found.`);
    }
    return teacher;
  }

  static async getCurrentTeacherProfile(userId) {
    const teacher = await TeachersRepository.findByUserId(userId);
    if (!teacher) {
      throw new NotFoundError('No faculty profile linked to your user account.');
    }
    return this.getTeacherById(teacher.id);
  }

  static async createTeacher(data, currentUser, req) {
    // 1. Verify user exists
    const user = await UsersRepository.findById(data.userId);
    if (!user) {
      throw new NotFoundError(`User with ID ${data.userId} does not exist.`);
    }

    // 2. Check if teacher profile already exists for this user
    const existingByUser = await TeachersRepository.findByUserId(data.userId);
    if (existingByUser) {
      throw new ConflictError(`User ID ${data.userId} already has an active faculty profile.`);
    }

    // 3. Verify department exists
    const department = await DepartmentsRepository.findById(data.departmentId);
    if (!department) {
      throw new NotFoundError(`Department with ID ${data.departmentId} does not exist.`);
    }

    // 4. Verify uniqueness of employeeId
    const existingEmp = await TeachersRepository.findByEmployeeId(data.employeeId);
    if (existingEmp) {
      throw new ConflictError(`Teacher with employee ID "${data.employeeId}" already exists.`);
    }

    // 5. Create profile
    const created = await TeachersRepository.create(data);

    // 6. Audit log
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_PROFILE_CREATE',
      resource: 'teachers',
      resourceId: created.id,
      details: {
        userId: data.userId,
        employeeId: data.employeeId,
        departmentId: data.departmentId,
        designation: data.designation,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return TeachersRepository.findById(created.id);
  }

  static async updateTeacher(id, data, currentUser, req) {
    const existing = await TeachersRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Teacher profile with ID ${id} not found.`);
    }

    if (data.departmentId) {
      const department = await DepartmentsRepository.findById(data.departmentId);
      if (!department) {
        throw new NotFoundError(`Department with ID ${data.departmentId} does not exist.`);
      }
    }

    const updated = await TeachersRepository.update(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_PROFILE_UPDATE',
      resource: 'teachers',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return TeachersRepository.findById(id);
  }

  static async getAssignedSections(teacherId, sessionId, currentUser) {
    const teacher = await this.getTeacherById(teacherId);

    // If teacher role, verify accessing self or admin
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(teacher.userId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only view your own assigned teaching sections.');
      }
    }

    return TeachersRepository.getAssignedSections(teacherId, sessionId);
  }
}

module.exports = TeachersService;
