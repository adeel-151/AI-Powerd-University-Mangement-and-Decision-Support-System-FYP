const StudentsRepository = require('./students.repository');
const ProgramsRepository = require('../university/programs/programs.repository');
const UsersRepository = require('../users/users.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError, ConflictError, AuthorizationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class StudentsService {
  static async listStudents(query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [students, total] = await Promise.all([
      StudentsRepository.listAll({
        limit,
        offset,
        programId: query.programId,
        departmentId: query.departmentId,
        semester: query.semester,
        status: query.status,
        search: query.search,
      }),
      StudentsRepository.countAll({
        programId: query.programId,
        departmentId: query.departmentId,
        semester: query.semester,
        status: query.status,
        search: query.search,
      }),
    ]);

    return {
      students,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getStudentById(id, currentUser) {
    const student = await StudentsRepository.findById(id);
    if (!student) {
      throw new NotFoundError(`Student profile with ID ${id} not found.`);
    }

    // Role boundary: students can only access their own profile
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (String(student.userId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to view your own student profile.');
      }
    }

    return student;
  }

  static async getCurrentStudentProfile(userId) {
    const student = await StudentsRepository.findByUserId(userId);
    if (!student) {
      throw new NotFoundError('No student academic profile linked to your user account.');
    }
    return this.getStudentById(student.id, { id: userId, roles: [ROLES.STUDENT] });
  }

  static async createStudent(data, currentUser, req) {
    // 1. Verify user exists
    const user = await UsersRepository.findById(data.userId);
    if (!user) {
      throw new NotFoundError(`User with ID ${data.userId} does not exist.`);
    }

    // 2. Check if student profile already exists for this user
    const existingByUser = await StudentsRepository.findByUserId(data.userId);
    if (existingByUser) {
      throw new ConflictError(`User ID ${data.userId} already has an active student profile.`);
    }

    // 3. Verify program exists
    const program = await ProgramsRepository.findById(data.programId);
    if (!program) {
      throw new NotFoundError(`Program with ID ${data.programId} does not exist.`);
    }

    // 4. Verify uniqueness of roll number & registration number
    const [existingRoll, existingReg] = await Promise.all([
      StudentsRepository.findByRollNumber(data.rollNumber),
      StudentsRepository.findByRegistrationNo(data.registrationNo),
    ]);

    if (existingRoll) {
      throw new ConflictError(`Student with roll number "${data.rollNumber}" already exists.`);
    }
    if (existingReg) {
      throw new ConflictError(`Student with registration number "${data.registrationNo}" already exists.`);
    }

    // 5. Create profile
    const created = await StudentsRepository.create(data);

    // 6. Audit log
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_PROFILE_CREATE',
      resource: 'students',
      resourceId: created.id,
      details: {
        userId: data.userId,
        rollNumber: data.rollNumber,
        registrationNo: data.registrationNo,
        programId: data.programId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return StudentsRepository.findById(created.id);
  }

  static async updateStudent(id, data, currentUser, req) {
    const existing = await StudentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Student profile with ID ${id} not found.`);
    }

    if (data.programId) {
      const program = await ProgramsRepository.findById(data.programId);
      if (!program) {
        throw new NotFoundError(`Program with ID ${data.programId} does not exist.`);
      }
    }

    const updated = await StudentsRepository.update(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_PROFILE_UPDATE',
      resource: 'students',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return StudentsRepository.findById(id);
  }

  static async getAcademicSummary(id, currentUser) {
    const student = await this.getStudentById(id, currentUser);
    return StudentsRepository.getAcademicSummary(student.id);
  }
}

module.exports = StudentsService;
