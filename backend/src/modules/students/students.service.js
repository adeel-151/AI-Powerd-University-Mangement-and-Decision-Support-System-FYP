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

  static async generateRollNumber(query) {
    const { programId, departmentId, deptCode, year } = query;
    return StudentsRepository.getNextRollNumber({
      programId: programId ? parseInt(programId, 10) : undefined,
      departmentId: departmentId ? parseInt(departmentId, 10) : undefined,
      deptCode,
      year: year ? parseInt(year, 10) : new Date().getFullYear(),
    });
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

    // Department boundary check for Department Admins
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (Number(currentUser.departmentId) !== Number(program.departmentId)) {
        throw new AuthorizationError('You are only authorized to admit students into your assigned department.');
      }
    }

    // Auto-generate sequential roll number & registration number if not provided, empty, or 'AUTO'
    let finalRollNumber = data.rollNumber ? String(data.rollNumber).trim() : '';
    let finalRegistrationNo = data.registrationNo ? String(data.registrationNo).trim() : '';

    if (!finalRollNumber || finalRollNumber.toUpperCase() === 'AUTO') {
      const admissionYear = data.admissionDate ? new Date(data.admissionDate).getFullYear() : new Date().getFullYear();
      const generated = await StudentsRepository.getNextRollNumber({
        programId: data.programId,
        year: admissionYear,
      });
      finalRollNumber = generated.rollNumber;
    }

    if (!finalRegistrationNo || finalRegistrationNo.toUpperCase() === 'AUTO') {
      finalRegistrationNo = finalRollNumber;
    }

    // Verify uniqueness of roll number & registration number
    const [existingRoll, existingReg] = await Promise.all([
      StudentsRepository.findByRollNumber(finalRollNumber),
      StudentsRepository.findByRegistrationNo(finalRegistrationNo),
    ]);

    if (existingRoll) {
      throw new ConflictError(`Student with roll number "${finalRollNumber}" already exists in records.`);
    }
    if (existingReg) {
      throw new ConflictError(`Student with registration number "${finalRegistrationNo}" already exists in records.`);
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
          rollNumber: finalRollNumber,
          registrationNo: finalRegistrationNo,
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
    if (data.phoneNumber !== undefined) {
      userFields.phoneNumber = data.phoneNumber === '' ? null : data.phoneNumber;
    }
    if (data.isActive !== undefined) userFields.isActive = data.isActive;

    const studentFields = { ...data };
    delete studentFields.firstName;
    delete studentFields.lastName;
    delete studentFields.email;
    delete studentFields.phoneNumber;
    delete studentFields.isActive;

    if (studentFields.admissionDate === '' || studentFields.admissionDate === null) {
      delete studentFields.admissionDate;
    }
    if (studentFields.admissionQuota === '' || studentFields.admissionQuota === null) {
      delete studentFields.admissionQuota;
    }
    const nullableOptionalKeys = [
      'gender',
      'dateOfBirth',
      'cnic',
      'fatherName',
      'guardianPhone',
      'address',
      'city',
      'previousDegree',
      'previousMarksPercentage',
      'previousGpa',
      'previousInstitution',
    ];
    for (const key of nullableOptionalKeys) {
      if (studentFields[key] === '') {
        studentFields[key] = null;
      }
    }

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

  static async validateBulkStudents(rows, currentUser) {
    if (!rows || rows.length === 0) {
      throw new ValidationError('No student records provided for validation.');
    }

    const programs = await ProgramsRepository.listAll();
    const programMap = new Map();
    programs.forEach((p) => {
      programMap.set(String(p.id), p);
      programMap.set(p.code.toUpperCase(), p);
      programMap.set(p.name.toLowerCase(), p);
    });

    const candidateEmails = rows.map((r) => r.email || r.Email || '').filter(Boolean);
    const candidateRolls = rows.map((r) => r.rollNumber || r.roll_number || r['Roll Number'] || '').filter(Boolean);
    const candidateRegs = rows.map((r) => r.registrationNo || r.registration_no || r['Registration Number'] || '').filter(Boolean);

    const [existingEmailsInDb, { rolls: existingRollsInDb, regs: existingRegsInDb }, deptSeqMap] = await Promise.all([
      StudentsRepository.findExistingEmails(candidateEmails),
      StudentsRepository.findExistingRollsAndRegs(candidateRolls, candidateRegs),
      StudentsRepository.getAllDepartmentMaxSequences(),
    ]);

    const seenEmailsInBatch = new Set();
    const seenRollsInBatch = new Set();
    const seenRegsInBatch = new Set();

    const errors = [];
    const warnings = [];
    const validStudents = [];

    rows.forEach((rawRow, idx) => {
      const rowNum = idx + 1;
      const firstName = String(rawRow.firstName || rawRow.first_name || rawRow['First Name'] || '').trim();
      const lastName = String(rawRow.lastName || rawRow.last_name || rawRow['Last Name'] || '').trim();
      const email = String(rawRow.email || rawRow.Email || '').trim().toLowerCase();
      const rollNumber = String(rawRow.rollNumber || rawRow.roll_number || rawRow['Roll Number'] || '').trim();
      const registrationNo = String(rawRow.registrationNo || rawRow.registration_no || rawRow['Registration Number'] || '').trim();
      const rawProg = String(rawRow.programId || rawRow.program || rawRow.programCode || rawRow['Degree Program'] || 'BSCS').trim();
      const currentSemester = parseInt(rawRow.currentSemester || rawRow.semester || rawRow['Semester'] || 1, 10);
      const rawCgpa = rawRow.cgpa !== undefined && rawRow.cgpa !== null ? Number(rawRow.cgpa) : null;
      const phoneNumber = String(rawRow.phoneNumber || rawRow.phone || rawRow['Phone Number'] || '0300-1234567').trim();
      const gender = String(rawRow.gender || rawRow.Gender || 'Male').trim();
      const cnic = String(rawRow.cnic || rawRow.CNIC || '35201-1234567-1').trim();
      const fatherName = String(rawRow.fatherName || rawRow.father_name || rawRow['Father Name'] || 'Guardian').trim();
      const guardianPhone = String(rawRow.guardianPhone || rawRow.guardian_phone || rawRow['Guardian Phone'] || phoneNumber).trim();
      const address = String(rawRow.address || rawRow.Address || 'Campus Residence').trim();
      const city = String(rawRow.city || rawRow.City || 'Islamabad').trim();
      const admissionQuota = String(rawRow.admissionQuota || rawRow.quota || rawRow['Admission Quota'] || 'merit').trim().toLowerCase();
      const admissionDate = rawRow.admissionDate || new Date().toISOString().split('T')[0];
      const previousDegree = String(rawRow.previousDegree || rawRow['Previous Degree'] || 'Intermediate HSSC').trim();

      let rowHasError = false;

      // 1. Mandatory Identity Check
      if (!firstName || !lastName) {
        errors.push({ row: rowNum, field: 'name', value: `${firstName} ${lastName}`, reason: 'First and Last name are both required.' });
        rowHasError = true;
      }

      // 2. Email Validation & Duplicate Check
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRegex.test(email)) {
        errors.push({ row: rowNum, field: 'email', value: email, reason: 'Invalid university email address.' });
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

      // 3. Program Resolution & Department Scoping
      const matchedProg = programMap.get(rawProg) || programMap.get(rawProg.toUpperCase()) || programMap.get(rawProg.toLowerCase());
      let progDeptCode = 'CS';
      if (!matchedProg) {
        errors.push({ row: rowNum, field: 'program', value: rawProg, reason: `Unknown degree program "${rawProg}". Must match a valid university program.` });
        rowHasError = true;
      } else {
        progDeptCode = matchedProg.departmentCode || matchedProg.code.replace('BS', '') || 'CS';
        // Department boundary check for Department Admins
        if (
          currentUser &&
          currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
          !currentUser.roles.includes(ROLES.SUPER_ADMIN)
        ) {
          if (Number(matchedProg.departmentId) !== Number(currentUser.departmentId)) {
            errors.push({
              row: rowNum,
              field: 'program',
              value: matchedProg.code,
              reason: `Program "${matchedProg.code}" belongs to department ${matchedProg.departmentName}. You are only authorized to import into your assigned department.`,
            });
            rowHasError = true;
          }
        }
      }

      // 4. Sequential Roll Number Resolution & Duplicate Check
      let finalRoll = rollNumber;
      let finalReg = registrationNo;
      let isAutoGenerated = false;

      if (!finalRoll || finalRoll.toUpperCase() === 'AUTO') {
        const targetYear = admissionDate ? new Date(admissionDate).getFullYear() : new Date().getFullYear();
        deptSeqMap[progDeptCode] = (deptSeqMap[progDeptCode] || 0) + 1;
        const nextSeq = deptSeqMap[progDeptCode];
        finalRoll = `US-${targetYear}-${progDeptCode}-${String(nextSeq).padStart(5, '0')}`;
        isAutoGenerated = true;
      }

      if (seenRollsInBatch.has(finalRoll.toLowerCase())) {
        errors.push({ row: rowNum, field: 'rollNumber', value: finalRoll, reason: 'Duplicate roll number in uploaded batch.' });
        rowHasError = true;
      } else if (existingRollsInDb.includes(finalRoll.toLowerCase())) {
        errors.push({ row: rowNum, field: 'rollNumber', value: finalRoll, reason: 'Roll number already exists in student records.' });
        rowHasError = true;
      } else {
        seenRollsInBatch.add(finalRoll.toLowerCase());
      }

      // 5. Registration Number Check
      if (!finalReg || finalReg.toUpperCase() === 'AUTO') {
        finalReg = finalRoll;
      }

      if (seenRegsInBatch.has(finalReg.toLowerCase())) {
        errors.push({ row: rowNum, field: 'registrationNo', value: finalReg, reason: 'Duplicate registration number in uploaded batch.' });
        rowHasError = true;
      } else if (existingRegsInDb.includes(finalReg.toLowerCase())) {
        errors.push({ row: rowNum, field: 'registrationNo', value: finalReg, reason: 'Registration number already exists in records.' });
        rowHasError = true;
      } else {
        seenRegsInBatch.add(finalReg.toLowerCase());
      }

      // 6. Semester & CGPA Business Rules
      let normalizedCgpa = 0.0;
      if (currentSemester === 1) {
        normalizedCgpa = 0.0;
        if (rawCgpa && rawCgpa > 0) {
          warnings.push({ row: rowNum, field: 'cgpa', message: 'Semester 1 intake CGPA reset to 0.00 as per university examination policy.' });
        }
      } else {
        if (rawCgpa === null || isNaN(rawCgpa) || rawCgpa < 1.0 || rawCgpa > 4.0) {
          normalizedCgpa = 2.50; // default passing GPA if missing with warning
          warnings.push({ row: rowNum, field: 'cgpa', message: `Semester ${currentSemester} student had invalid CGPA; assigned standard baseline 2.50.` });
        } else {
          normalizedCgpa = rawCgpa;
        }
      }

      if (!rowHasError && matchedProg) {
        validStudents.push({
          rowNumber: rowNum,
          firstName,
          lastName,
          email,
          phoneNumber,
          gender,
          cnic,
          fatherName,
          guardianPhone,
          address,
          city,
          rollNumber: finalRoll,
          registrationNo: finalReg,
          autoGenerated: isAutoGenerated,
          programId: matchedProg.id,
          programName: matchedProg.name,
          programCode: matchedProg.code,
          currentSemester: isNaN(currentSemester) ? 1 : Math.min(12, Math.max(1, currentSemester)),
          cgpa: normalizedCgpa,
          admissionQuota,
          admissionDate,
          previousDegree,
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
      const validItem = validStudents.find((v) => v.rowNumber === rowNum);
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
        validRows: validStudents.length,
        errorRows: errorRowSet.size,
        warningRows: warningRowSet.size,
      },
      results: rowResults,
      preview: validStudents.slice(0, 50),
      validStudents,
      errors,
      warnings,
    };
  }

  static async importBulkStudents(students, currentUser, req) {
    if (!students || students.length === 0) {
      throw new ValidationError('No validated student records provided to import.');
    }

    const passwordHash = await hashPassword('Password123!');
    const studentRoleId = await UsersRepository.findRoleIdByName(ROLES.STUDENT);

    // Chunk imports in batches of 50 for transaction reliability
    const chunkSize = 50;
    let totalImported = 0;

    for (let i = 0; i < students.length; i += chunkSize) {
      const chunk = students.slice(i, i + chunkSize);
      await withTransaction(async (client) => {
        for (const s of chunk) {
          // 1. Create User
          const userRes = await client.query(
            `INSERT INTO users (email, password_hash, first_name, last_name, phone_number, is_active)
             VALUES ($1, $2, $3, $4, $5, TRUE)
             RETURNING id`,
            [s.email, passwordHash, s.firstName, s.lastName, s.phoneNumber]
          );
          const userId = userRes.rows[0].id;

          // 2. Assign role
          if (studentRoleId) {
            await client.query(
              `INSERT INTO user_roles (user_id, role_id, assigned_by)
               VALUES ($1, $2, $3)
               ON CONFLICT DO NOTHING`,
              [userId, studentRoleId, currentUser?.id || null]
            );
          }

          // 3. Create Student profile
          await client.query(
            `INSERT INTO students (
               user_id, roll_number, registration_no, program_id, current_semester,
               cgpa, admission_date, status, gender, cnic, father_name, guardian_phone,
               address, city, admission_quota, previous_degree
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
            [
              userId,
              s.rollNumber,
              s.registrationNo,
              s.programId,
              s.currentSemester || 1,
              s.cgpa || 0.0,
              s.admissionDate || new Date().toISOString().split('T')[0],
              s.status || 'active',
              s.gender || 'Male',
              s.cnic || null,
              s.fatherName || null,
              s.guardianPhone || null,
              s.address || null,
              s.city || null,
              s.admissionQuota || 'merit',
              s.previousDegree || null,
            ]
          );
          totalImported++;
        }
      });
    }

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_BULK_IMPORT',
      resource: 'students',
      resourceId: null,
      details: {
        importedCount: totalImported,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { importedCount: totalImported };
  }

  static async bulkUpdateStatus(studentIds, status, currentUser, req) {
    if (!studentIds || studentIds.length === 0) {
      throw new ValidationError('Student IDs array cannot be empty.');
    }

    // Department boundary check
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      const unauthorized = await StudentsRepository.checkDepartmentOwnership(studentIds, currentUser.departmentId);
      if (unauthorized.length > 0) {
        throw new AuthorizationError(
          `Unauthorized: ${unauthorized.length} selected student(s) belong to other departments.`
        );
      }
    }

    const updated = await StudentsRepository.bulkUpdateStatus(studentIds, status);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_BULK_STATUS_UPDATE',
      resource: 'students',
      resourceId: null,
      details: {
        updatedCount: updated.length,
        status,
        studentIds,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { updatedCount: updated.length };
  }

  static async bulkAssign(studentIds, { currentSemester, programId }, currentUser, req) {
    if (!studentIds || studentIds.length === 0) {
      throw new ValidationError('Student IDs array cannot be empty.');
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      const unauthorized = await StudentsRepository.checkDepartmentOwnership(studentIds, currentUser.departmentId);
      if (unauthorized.length > 0) {
        throw new AuthorizationError(
          `Unauthorized: ${unauthorized.length} selected student(s) belong to other departments.`
        );
      }
    }

    const updated = await StudentsRepository.bulkAssign(studentIds, {
      semester: currentSemester,
      programId,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'STUDENT_BULK_ASSIGN',
      resource: 'students',
      resourceId: null,
      details: {
        updatedCount: updated.length,
        currentSemester,
        programId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { updatedCount: updated.length };
  }
}

module.exports = StudentsService;
