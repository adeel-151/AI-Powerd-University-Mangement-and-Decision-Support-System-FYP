const StudentsRepository = require('./students.repository');
const ProgramsRepository = require('../university/programs/programs.repository');
const UsersRepository = require('../users/users.repository');
const AuditService = require('../../services/audit.service');
const { withTransaction } = require('../../database/transaction');
const { hashPassword } = require('../../utils/password');
const { NotFoundError, ConflictError, AuthorizationError, ValidationError } = require('../../errors/app-error');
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
    const semester = Number(data.currentSemester) || 1;

    // Academic Business Validation:
    // Semester 1: Fresh intake must have CGPA = 0.00 (cannot fabricate prior university GPA).
    // Semester > 1: Lateral entry / transfer MUST have valid CGPA (1.00 - 4.00) and previous semester GPA (1.00 - 4.00).
    let normalizedCgpa = 0.0;
    if (semester === 1) {
      normalizedCgpa = 0.0;
      if (!data.previousMarksPercentage || Number(data.previousMarksPercentage) < 40) {
        throw new ValidationError('First semester applicants must provide valid prior intermediate / high school marks percentage (minimum 40%).');
      }
    } else {
      if (data.cgpa === undefined || data.cgpa === null || Number(data.cgpa) < 1.0 || Number(data.cgpa) > 4.0) {
        throw new ValidationError(`Students enrolling directly into Semester ${semester} must have a valid prior Cumulative CGPA between 1.00 and 4.00.`);
      }
      if (data.previousGpa === undefined || data.previousGpa === null || Number(data.previousGpa) < 1.0 || Number(data.previousGpa) > 4.0) {
        throw new ValidationError(`Students enrolling directly into Semester ${semester} must provide their Previous Semester GPA between 1.00 and 4.00.`);
      }
      normalizedCgpa = Number(data.cgpa);
    }

    // Verify program exists
    const program = await ProgramsRepository.findById(data.programId);
    if (!program) {
      throw new NotFoundError(`Degree Program with ID ${data.programId} does not exist.`);
    }

    // Verify uniqueness of roll number & registration number
    const [existingRoll, existingReg] = await Promise.all([
      StudentsRepository.findByRollNumber(data.rollNumber),
      StudentsRepository.findByRegistrationNo(data.registrationNo),
    ]);

    if (existingRoll) {
      throw new ConflictError(`Student with roll number "${data.rollNumber}" already exists in records.`);
    }
    if (existingReg) {
      throw new ConflictError(`Student with registration number "${data.registrationNo}" already exists in records.`);
    }

    // If userId not provided, check email uniqueness before starting transaction
    if (!data.userId && data.email) {
      const existingEmail = await UsersRepository.findByEmail(data.email);
      if (existingEmail) {
        throw new ConflictError(`A user with email "${data.email}" is already registered in the system.`);
      }
    }

    // Execute atomic creation in transaction
    const createdStudent = await withTransaction(async (client) => {
      let targetUserId = data.userId;

      if (!targetUserId) {
        // Create unified security user
        const passwordHash = await hashPassword(data.password || 'Password123!');
        const newUser = await UsersRepository.createUser(
          {
            email: data.email,
            passwordHash,
            firstName: data.firstName,
            lastName: data.lastName,
            phoneNumber: data.phoneNumber,
          },
          client
        );

        targetUserId = newUser.id;

        // Assign 'student' role
        const studentRoleId = await UsersRepository.findRoleIdByName(ROLES.STUDENT, client);
        if (studentRoleId) {
          await UsersRepository.assignRole(newUser.id, studentRoleId, currentUser?.id || null, client);
        }
      } else {
        const user = await UsersRepository.findById(targetUserId);
        if (!user) {
          throw new NotFoundError(`User with ID ${targetUserId} does not exist.`);
        }
        const existingByUser = await StudentsRepository.findByUserId(targetUserId);
        if (existingByUser) {
          throw new ConflictError(`User ID ${targetUserId} already has an active student profile.`);
        }
      }

      // Create Student profile
      const student = await StudentsRepository.create(
        {
          userId: targetUserId,
          rollNumber: data.rollNumber,
          registrationNo: data.registrationNo,
          programId: data.programId,
          currentSemester: semester,
          cgpa: normalizedCgpa,
          admissionDate: data.admissionDate || new Date().toISOString().split('T')[0],
          status: data.status || 'active',
          gender: data.gender,
          dateOfBirth: data.dateOfBirth,
          cnic: data.cnic,
          fatherName: data.fatherName,
          guardianPhone: data.guardianPhone,
          address: data.address,
          city: data.city,
          admissionQuota: data.admissionQuota || 'merit',
          previousDegree: data.previousDegree,
          previousMarksPercentage: data.previousMarksPercentage,
          previousGpa: data.previousGpa,
          previousInstitution: data.previousInstitution,
        },
        client
      );

      return student;
    });

    // Audit log
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_PROFILE_CREATE',
      resource: 'students',
      resourceId: createdStudent.id,
      details: {
        userId: createdStudent.userId,
        rollNumber: createdStudent.rollNumber,
        registrationNo: createdStudent.registrationNo,
        programId: createdStudent.programId,
        semester,
        cgpa: normalizedCgpa,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return StudentsRepository.findById(createdStudent.id);
  }

  static async updateStudent(id, data, currentUser, req) {
    const existing = await StudentsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Student profile with ID ${id} not found.`);
    }

    // Check unique conflicts if rollNumber is being changed
    if (data.rollNumber && data.rollNumber.toLowerCase() !== existing.rollNumber.toLowerCase()) {
      const existingRoll = await StudentsRepository.findByRollNumber(data.rollNumber);
      if (existingRoll && String(existingRoll.id) !== String(id)) {
        throw new ConflictError(`Another student with roll number "${data.rollNumber}" already exists.`);
      }
    }

    // Check unique conflicts if registrationNo is being changed
    if (data.registrationNo && data.registrationNo.toLowerCase() !== existing.registrationNo.toLowerCase()) {
      const existingReg = await StudentsRepository.findByRegistrationNo(data.registrationNo);
      if (existingReg && String(existingReg.id) !== String(id)) {
        throw new ConflictError(`Another student with registration number "${data.registrationNo}" already exists.`);
      }
    }

    // Check unique conflicts if email is being changed
    if (data.email && data.email.toLowerCase() !== existing.email.toLowerCase()) {
      const existingEmail = await UsersRepository.findByEmail(data.email);
      if (existingEmail && String(existingEmail.id) !== String(existing.userId)) {
        throw new ConflictError(`Another user with email "${data.email}" already exists.`);
      }
    }

    // Check program existence if changed
    if (data.programId && Number(data.programId) !== Number(existing.programId)) {
      const program = await ProgramsRepository.findById(data.programId);
      if (!program) {
        throw new NotFoundError(`Degree program with ID ${data.programId} does not exist.`);
      }
    }

    // Separate user fields from student fields
    const userFields = {};
    if (data.firstName !== undefined) userFields.firstName = data.firstName;
    if (data.lastName !== undefined) userFields.lastName = data.lastName;
    if (data.email !== undefined) userFields.email = data.email;
    if (data.phoneNumber !== undefined) userFields.phoneNumber = data.phoneNumber;
    if (data.isActive !== undefined) userFields.isActive = data.isActive;

    const studentFields = { ...data };
    delete studentFields.firstName;
    delete studentFields.lastName;
    delete studentFields.email;
    delete studentFields.phoneNumber;
    delete studentFields.isActive;

    // Execute atomic update
    await withTransaction(async (client) => {
      // 1. Update user fields if provided
      if (Object.keys(userFields).length > 0) {
        const userSetClauses = [];
        const userParams = [existing.userId];
        let uIdx = 2;

        if (userFields.firstName !== undefined) {
          userSetClauses.push(`first_name = $${uIdx++}`);
          userParams.push(userFields.firstName);
        }
        if (userFields.lastName !== undefined) {
          userSetClauses.push(`last_name = $${uIdx++}`);
          userParams.push(userFields.lastName);
        }
        if (userFields.email !== undefined) {
          userSetClauses.push(`email = $${uIdx++}`);
          userParams.push(userFields.email);
        }
        if (userFields.phoneNumber !== undefined) {
          userSetClauses.push(`phone_number = $${uIdx++}`);
          userParams.push(userFields.phoneNumber);
        }
        if (userFields.isActive !== undefined) {
          userSetClauses.push(`is_active = $${uIdx++}`);
          userParams.push(userFields.isActive);
        }

        if (userSetClauses.length > 0) {
          await client.query(
            `UPDATE users SET ${userSetClauses.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
            userParams
          );
        }
      }

      // 2. Update student fields if provided
      if (Object.keys(studentFields).length > 0) {
        await StudentsRepository.update(id, studentFields, client);
      }
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_PROFILE_UPDATE',
      resource: 'students',
      resourceId: id,
      details: {
        updatedFields: Object.keys(data),
        rollNumber: data.rollNumber || existing.rollNumber,
      },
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
