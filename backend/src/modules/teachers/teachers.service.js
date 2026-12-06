const TeachersRepository = require('./teachers.repository');
const DepartmentsRepository = require('../university/departments/departments.repository');
const UsersRepository = require('../users/users.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError, ConflictError, AuthorizationError, ValidationError, BadRequestError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');
const { withTransaction } = require('../../database/transaction');
const { hashPassword } = require('../../utils/password');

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
    // 1. Department boundary enforcement for Department Admins
    if (
      currentUser &&
      currentUser.roles?.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles?.includes(ROLES.SUPER_ADMIN)
    ) {
      if (currentUser.departmentId && Number(data.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('You are only authorized to onboard faculty within your assigned department.');
      }
    }

    // 2. Verify department exists
    const department = await DepartmentsRepository.findById(data.departmentId);
    if (!department) {
      throw new NotFoundError(`Department with ID ${data.departmentId} does not exist.`);
    }

    // 3. Verify uniqueness of employeeId
    const existingEmp = await TeachersRepository.findByEmployeeId(data.employeeId);
    if (existingEmp) {
      throw new ConflictError(`Teacher with employee ID "${data.employeeId}" already exists.`);
    }

    // 4. Verify user / email uniqueness before starting transaction
    if (!data.userId && data.email) {
      const existingEmail = await UsersRepository.findByEmail(data.email);
      if (existingEmail) {
        throw new ConflictError(`A user with email "${data.email}" is already registered.`);
      }
    }

    // 5. Execute atomic creation (linked user OR inline new user + teacher role)
    const created = await withTransaction(async (client) => {
      let targetUserId = data.userId;

      if (targetUserId) {
        const user = await UsersRepository.findById(targetUserId);
        if (!user) {
          throw new NotFoundError(`User with ID ${targetUserId} does not exist.`);
        }
        const existingByUser = await TeachersRepository.findByUserId(targetUserId);
        if (existingByUser) {
          throw new ConflictError(`User ID ${targetUserId} already has an active faculty profile.`);
        }
      } else {
        const passwordHash = await hashPassword(data.password || 'Password123!');
        const newUser = await UsersRepository.createUser(
          {
            email: data.email,
            passwordHash,
            firstName: data.firstName,
            lastName: data.lastName,
            phoneNumber: data.phoneNumber || null,
          },
          client
        );
        targetUserId = newUser.id;

        const teacherRoleId = await UsersRepository.findRoleIdByName(ROLES.TEACHER, client);
        if (teacherRoleId) {
          await UsersRepository.assignRole(newUser.id, teacherRoleId, currentUser?.id || null, client);
        }
      }

      return TeachersRepository.create(
        {
          ...data,
          userId: targetUserId,
        },
        client
      );
    });

    // 6. Audit log
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_PROFILE_CREATE',
      resource: 'teachers',
      resourceId: created.id,
      details: {
        userId: created.userId,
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

    // 1. Update linked User record if user fields are present
    if (data.firstName !== undefined || data.lastName !== undefined || data.phoneNumber !== undefined) {
      await TeachersRepository.updateLinkedUser(existing.userId, {
        firstName: data.firstName,
        lastName: data.lastName,
        phoneNumber: data.phoneNumber,
      });
    }

    // 2. Update Teacher record
    await TeachersRepository.update(id, data);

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

  static async resetTeacherPassword(id, { newPassword, autoGenerate } = {}, currentUser, req) {
    const teacher = await TeachersRepository.findById(id);
    if (!teacher) {
      throw new NotFoundError(`Teacher profile with ID ${id} not found.`);
    }

    // Generate or use provided password
    let passwordToSet = newPassword;
    if (autoGenerate || !passwordToSet || !passwordToSet.trim()) {
      const randomSuffix = Math.random().toString(36).slice(-6);
      passwordToSet = `UniSmart@${randomSuffix}!`;
    }

    if (passwordToSet.length < 8) {
      throw new BadRequestError('Password must be at least 8 characters long.');
    }

    const passwordHash = await hashPassword(passwordToSet);
    await TeachersRepository.updateUserPassword(teacher.userId, passwordHash);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_PASSWORD_RESET',
      resource: 'teachers',
      resourceId: id,
      details: {
        teacherId: id,
        userId: teacher.userId,
        email: teacher.email,
        resetBy: currentUser ? currentUser.id : 'system',
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return {
      message: `Password reset successfully for Prof. ${teacher.fullName}.`,
      temporaryPassword: passwordToSet,
      email: teacher.email,
      employeeId: teacher.employeeId,
    };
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

  static async validateBulkTeachers(rows, currentUser) {
    if (!rows || !Array.isArray(rows) || rows.length === 0) {
      throw new ValidationError('A non-empty array of faculty rows is required for bulk validation.');
    }

    const departments = await DepartmentsRepository.listAll({});
    const deptMap = new Map();
    departments.forEach((d) => {
      deptMap.set(String(d.id), d);
      deptMap.set(d.code?.toUpperCase(), d);
      deptMap.set(d.code?.toLowerCase(), d);
      deptMap.set(d.name?.toLowerCase(), d);
    });

    const validDesignations = ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Teaching Assistant'];

    const rawEmails = rows.map((r) => r.email?.trim() || '').filter(Boolean);
    const rawEmployeeIds = rows.map((r) => r.employeeId?.trim() || '').filter(Boolean);

    const [existingEmailsInDb, existingEmployeeIdsInDb] = await Promise.all([
      TeachersRepository.findExistingEmails(rawEmails),
      TeachersRepository.findExistingEmployeeIds(rawEmployeeIds),
    ]);

    const seenEmailsInBatch = new Set();
    const seenEmployeeIdsInBatch = new Set();
    const validTeachers = [];
    const errors = [];
    const warnings = [];

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    rows.forEach((row, idx) => {
      const rowNum = idx + 1;
      let rowHasError = false;

      const firstName = row.firstName?.trim() || '';
      const lastName = row.lastName?.trim() || '';
      const email = row.email?.trim().toLowerCase() || '';
      const employeeId = row.employeeId?.trim() || '';
      const rawDept = row.department?.toString().trim() || row.departmentId?.toString().trim() || '';
      const rawDesignation = row.designation?.trim() || 'Assistant Professor';
      const qualification = row.qualification?.trim() || 'Ph.D.';
      const specialization = row.specialization?.trim() || 'Computer Science';
      const phoneNumber = row.phoneNumber?.trim() || '+92-300-1234567';
      const joiningDate = row.joiningDate?.trim() || new Date().toISOString().split('T')[0];

      // 1. Mandatory Identity Check
      if (!firstName || !lastName) {
        errors.push({ row: rowNum, field: 'name', value: `${firstName} ${lastName}`.trim(), reason: 'First Name and Last Name are required.' });
        rowHasError = true;
      }

      // 2. Email Validation
      if (!email || !emailRegex.test(email)) {
        errors.push({ row: rowNum, field: 'email', value: email, reason: 'Valid university email address is required.' });
        rowHasError = true;
      } else if (seenEmailsInBatch.has(email)) {
        errors.push({ row: rowNum, field: 'email', value: email, reason: 'Duplicate email within uploaded batch.' });
        rowHasError = true;
      } else if (existingEmailsInDb.includes(email)) {
        errors.push({ row: rowNum, field: 'email', value: email, reason: 'Email already registered in university database.' });
        rowHasError = true;
      } else {
        seenEmailsInBatch.add(email);
      }

      // 3. Employee ID Validation
      if (!employeeId || employeeId.length < 3) {
        errors.push({ row: rowNum, field: 'employeeId', value: employeeId, reason: 'Employee ID is required (min 3 characters, e.g. EMP-CS-101).' });
        rowHasError = true;
      } else if (seenEmployeeIdsInBatch.has(employeeId.toLowerCase())) {
        errors.push({ row: rowNum, field: 'employeeId', value: employeeId, reason: 'Duplicate Employee ID in uploaded batch.' });
        rowHasError = true;
      } else if (existingEmployeeIdsInDb.includes(employeeId.toLowerCase())) {
        errors.push({ row: rowNum, field: 'employeeId', value: employeeId, reason: 'Employee ID already exists in faculty records.' });
        rowHasError = true;
      } else {
        seenEmployeeIdsInBatch.add(employeeId.toLowerCase());
      }

      // 4. Department Resolution & Security Isolation
      const matchedDept = deptMap.get(rawDept) || deptMap.get(rawDept.toUpperCase()) || deptMap.get(rawDept.toLowerCase());
      if (!matchedDept) {
        errors.push({ row: rowNum, field: 'department', value: rawDept, reason: `Unknown academic department "${rawDept}". Must match a valid university department.` });
        rowHasError = true;
      } else {
        // Department boundary check for Department Admin
        if (
          currentUser &&
          currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
          !currentUser.roles.includes(ROLES.SUPER_ADMIN)
        ) {
          if (Number(matchedDept.id) !== Number(currentUser.departmentId)) {
            errors.push({
              row: rowNum,
              field: 'department',
              value: matchedDept.name,
              reason: `Department "${matchedDept.name}" is outside your administrative scope. You can only onboard faculty into your assigned department.`,
            });
            rowHasError = true;
          }
        }
      }

      // 5. Designation Normalization & Max Workload Cap
      let normalizedDesignation = 'Assistant Professor';
      const matchedDesignation = validDesignations.find((d) => d.toLowerCase() === rawDesignation.toLowerCase());
      if (matchedDesignation) {
        normalizedDesignation = matchedDesignation;
      } else {
        warnings.push({ row: rowNum, field: 'designation', message: `Unrecognized designation "${rawDesignation}" normalized to "Assistant Professor".` });
      }

      let maxWorkload = 15;
      if (normalizedDesignation === 'Professor' || normalizedDesignation === 'Associate Professor') {
        maxWorkload = 12;
      } else if (normalizedDesignation === 'Lecturer' || normalizedDesignation === 'Teaching Assistant') {
        maxWorkload = 18;
      }

      if (!rowHasError && matchedDept) {
        validTeachers.push({
          rowNumber: rowNum,
          firstName,
          lastName,
          email,
          employeeId,
          departmentId: matchedDept.id,
          departmentName: matchedDept.name,
          departmentCode: matchedDept.code,
          designation: normalizedDesignation,
          qualification,
          specialization,
          phoneNumber,
          joiningDate,
          maxWorkloadHours: maxWorkload,
          status: 'active',
        });
      }
    });

    const errorRowSet = new Set(errors.map((e) => e.row));
    const warningRowSet = new Set(warnings.map((w) => w.row));

    const rowResults = rows.map((raw, idx) => {
      const rowNum = idx + 1;
      const rowErrors = errors.filter((e) => e.row === rowNum).map((e) => e.reason);
      const rowWarnings = warnings.filter((w) => w.row === rowNum).map((w) => w.message);
      const validItem = validTeachers.find((v) => v.rowNumber === rowNum);
      return {
        rowIndex: rowNum,
        data: raw,
        isValid: rowErrors.length === 0,
        errors: rowErrors,
        warnings: rowWarnings,
        resolved: validItem || null,
      };
    });

    return {
      summary: {
        totalRows: rows.length,
        validRows: validTeachers.length,
        errorRows: errorRowSet.size,
        warningRows: warningRowSet.size,
      },
      results: rowResults,
      preview: validTeachers.slice(0, 50),
      validTeachers,
      errors,
      warnings,
    };
  }

  static async importBulkTeachers(teachers, currentUser, req) {
    if (!teachers || teachers.length === 0) {
      throw new ValidationError('No validated faculty records provided to import.');
    }

    const passwordHash = await hashPassword('Password123!');
    const teacherRoleId = await UsersRepository.findRoleIdByName(ROLES.TEACHER);

    const chunkSize = 50;
    let totalImported = 0;

    for (let i = 0; i < teachers.length; i += chunkSize) {
      const chunk = teachers.slice(i, i + chunkSize);
      await withTransaction(async (client) => {
        for (const t of chunk) {
          // 1. Create User
          const userRes = await client.query(
            `INSERT INTO users (email, password_hash, first_name, last_name, phone_number, is_active)
             VALUES ($1, $2, $3, $4, $5, TRUE)
             RETURNING id`,
            [t.email, passwordHash, t.firstName, t.lastName, t.phoneNumber]
          );
          const userId = userRes.rows[0].id;

          // 2. Assign teacher role
          if (teacherRoleId) {
            await client.query(
              `INSERT INTO user_roles (user_id, role_id, assigned_by)
               VALUES ($1, $2, $3)
               ON CONFLICT DO NOTHING`,
              [userId, teacherRoleId, currentUser?.id || null]
            );
          }

          // 3. Create Teacher profile
          await client.query(
            `INSERT INTO teachers (
               user_id, employee_id, department_id, designation, qualification, specialization, joining_date, status
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              userId,
              t.employeeId,
              t.departmentId,
              t.designation,
              t.qualification || null,
              t.specialization || null,
              t.joiningDate || new Date().toISOString().split('T')[0],
              t.status || 'active',
            ]
          );
          totalImported++;
        }
      });
    }

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_BULK_IMPORT',
      resource: 'teachers',
      resourceId: null,
      details: {
        importedCount: totalImported,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { importedCount: totalImported };
  }

  static async bulkUpdateStatus(teacherIds, status, currentUser, req) {
    if (!teacherIds || teacherIds.length === 0) {
      throw new ValidationError('Teacher IDs array cannot be empty.');
    }

    let scopedDeptId = null;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      scopedDeptId = currentUser.departmentId;
      const owned = await TeachersRepository.checkDepartmentOwnership(teacherIds, scopedDeptId);
      if (owned.length !== teacherIds.length) {
        throw new AuthorizationError('You can only update status of faculty members belonging to your department.');
      }
    }

    const updated = await TeachersRepository.bulkUpdateStatus(teacherIds, status, scopedDeptId);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_BULK_STATUS_UPDATE',
      resource: 'teachers',
      resourceId: null,
      details: {
        affectedCount: updated.length,
        newStatus: status,
        teacherIds,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { updatedCount: updated.length };
  }

  static async allocateSection(teacherId, sectionId, currentUser, req) {
    const teacher = await this.getTeacherById(teacherId);

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (Number(teacher.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('You can only allocate courses to teachers within your assigned department.');
      }
    }

    // Check for schedule collision in timetable slots
    const clash = await TeachersRepository.checkTimetableClash(teacherId, sectionId);
    if (clash) {
      throw new ConflictError(
        `Timetable conflict detected! Professor is already teaching ${clash.existingCourseCode} (${clash.existingSectionName}) on ${clash.dayOfWeek.toUpperCase()} from ${clash.startTime} to ${clash.endTime}.`
      );
    }

    const allocated = await TeachersRepository.allocateSection(teacherId, sectionId);
    if (!allocated) {
      throw new NotFoundError(`Section ID ${sectionId} not found.`);
    }

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_SECTION_ALLOCATE',
      resource: 'sections',
      resourceId: sectionId,
      details: {
        teacherId,
        sectionId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return allocated;
  }

  static async deallocateSection(teacherId, sectionId, currentUser, req) {
    const teacher = await this.getTeacherById(teacherId);

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (Number(teacher.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('You can only modify course allocations within your assigned department.');
      }
    }

    const deallocated = await TeachersRepository.deallocateSection(teacherId, sectionId);
    if (!deallocated) {
      throw new NotFoundError(`Section ID ${sectionId} is not assigned to Teacher ID ${teacherId}.`);
    }

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TEACHER_SECTION_DEALLOCATE',
      resource: 'sections',
      resourceId: sectionId,
      details: {
        teacherId,
        sectionId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return deallocated;
  }

  static async getUnassignedSections(currentUser) {
    let deptId = null;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      deptId = currentUser.departmentId;
    }
    return TeachersRepository.getUnassignedSections(deptId);
  }
}

module.exports = TeachersService;
