const ExamsRepository = require('./exams.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const RoomsRepository = require('../university/rooms/rooms.repository');
const StudentsRepository = require('../students/students.repository');
const FeesService = require('../fees/fees.service');
const AuditService = require('../../services/audit.service');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class ExamsService {
  static async listExams(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let isPublished = query.isPublished;
    let departmentId = query.departmentId ? parseInt(query.departmentId, 10) : undefined;

    // Department Admin Scoping
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      departmentId = departmentId || currentUser.departmentId;
    }

    // Students should only see published exams
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      isPublished = true;
    }

    const [exams, total] = await Promise.all([
      ExamsRepository.listAll({
        limit,
        offset,
        sectionId: query.sectionId,
        courseId: query.courseId,
        sessionId: query.sessionId,
        departmentId,
        examType: query.examType,
        isPublished,
        search: query.search,
      }),
      ExamsRepository.countAll({
        sectionId: query.sectionId,
        courseId: query.courseId,
        sessionId: query.sessionId,
        departmentId,
        examType: query.examType,
        isPublished,
        search: query.search,
      }),
    ]);

    return {
      exams,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getExamById(id, currentUser) {
    const exam = await ExamsRepository.findById(id);
    if (!exam) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    // Students cannot view unpublished draft exams
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (!exam.isPublished) {
        throw new AuthorizationError('This examination schedule is not yet published.');
      }
    }

    return exam;
  }

  static async checkClashes({ roomId, sectionId, examDate, startTime, endTime, excludeExamId }) {
    const [roomClashes, sectionClashes] = await Promise.all([
      ExamsRepository.checkRoomClashes({ roomId, examDate, startTime, endTime, excludeExamId }),
      ExamsRepository.checkSectionClashes({ sectionId, examDate, startTime, endTime, excludeExamId }),
    ]);

    const hasConflict = roomClashes.length > 0 || sectionClashes.length > 0;
    return {
      hasConflict,
      roomClashes,
      sectionClashes,
    };
  }

  static async createExam(data, currentUser, req) {
    const section = await SectionsRepository.findById(data.sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${data.sectionId} not found.`);
    }

    let room = null;
    if (data.roomId) {
      room = await RoomsRepository.findById(data.roomId);
      if (!room) {
        throw new NotFoundError(`Room with ID ${data.roomId} not found.`);
      }
    }

    if (data.endTime <= data.startTime) {
      throw new ValidationError('Exam end time must be later than start time.');
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(section.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to schedule exams for sections you teach.');
      }
    }

    // Automated Conflict & Clash Detection
    const clash = await this.checkClashes({
      roomId: data.roomId,
      sectionId: data.sectionId,
      examDate: data.examDate,
      startTime: data.startTime,
      endTime: data.endTime,
    });

    if (clash.hasConflict) {
      const messages = [];
      if (clash.roomClashes.length > 0) {
        const rc = clash.roomClashes[0];
        messages.push(`Room conflict: ${rc.roomNumber || data.roomId} is already booked for "${rc.title}" (${rc.startTime} - ${rc.endTime}).`);
      }
      if (clash.sectionClashes.length > 0) {
        const sc = clash.sectionClashes[0];
        messages.push(`Section clash: ${sc.sectionName} already has "${sc.title}" scheduled on ${sc.examDate} (${sc.startTime} - ${sc.endTime}).`);
      }
      throw new ValidationError(`Examination Schedule Clash: ${messages.join(' ')}`);
    }

    const exam = await ExamsRepository.create(data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_SCHEDULE_CREATE',
      resource: 'exams',
      resourceId: exam.id,
      details: {
        sectionId: data.sectionId,
        examType: data.examType,
        title: data.title,
        examDate: data.examDate,
        roomId: data.roomId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return ExamsRepository.findById(exam.id);
  }

  static async updateExam(id, data, currentUser, req) {
    const existing = await ExamsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    const startTime = data.startTime || existing.startTime;
    const endTime = data.endTime || existing.endTime;
    const examDate = data.examDate || existing.examDate;
    const roomId = data.roomId !== undefined ? data.roomId : existing.roomId;
    const sectionId = data.sectionId || existing.sectionId;

    if (endTime <= startTime) {
      throw new ValidationError('Exam end time must be later than start time.');
    }

    if (data.roomId) {
      const room = await RoomsRepository.findById(data.roomId);
      if (!room) {
        throw new NotFoundError(`Room with ID ${data.roomId} not found.`);
      }
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only update exams for classes you instruct.');
      }
    }

    // Check conflict if time, date, room, or section changed
    if (data.startTime || data.endTime || data.examDate || data.roomId !== undefined) {
      const clash = await this.checkClashes({
        roomId,
        sectionId,
        examDate,
        startTime,
        endTime,
        excludeExamId: id,
      });

      if (clash.hasConflict) {
        const messages = [];
        if (clash.roomClashes.length > 0) {
          const rc = clash.roomClashes[0];
          messages.push(`Room conflict: ${rc.roomNumber} is already booked for "${rc.title}" (${rc.startTime} - ${rc.endTime}).`);
        }
        if (clash.sectionClashes.length > 0) {
          const sc = clash.sectionClashes[0];
          messages.push(`Section clash: ${sc.sectionName} already has "${sc.title}" scheduled at that time.`);
        }
        throw new ValidationError(`Examination Schedule Clash: ${messages.join(' ')}`);
      }
    }

    await ExamsRepository.update(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_SCHEDULE_UPDATE',
      resource: 'exams',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return ExamsRepository.findById(id);
  }

  static async setPublished(id, isPublished, currentUser, req) {
    const existing = await ExamsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only publish exams for sections you instruct.');
      }
    }

    const updated = await ExamsRepository.setPublished(id, isPublished);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_PUBLISH_STATUS',
      resource: 'exams',
      resourceId: id,
      details: { isPublished },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }

  static async deleteExam(id, currentUser, req) {
    const existing = await ExamsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Exam with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only delete exams for your own sections.');
      }
    }

    await ExamsRepository.delete(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'EXAM_SCHEDULE_DELETE',
      resource: 'exams',
      resourceId: id,
      details: { title: existing.title, sectionId: existing.sectionId },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }

  static async getStudentSchedule(currentUser) {
    let studentId = currentUser.studentId;
    if (!studentId) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (!student) {
        throw new NotFoundError('Student profile not found for current user.');
      }
      studentId = student.id;
    }

    const schedule = await ExamsRepository.getStudentExamSchedule(studentId);
    return schedule;
  }

  static async getStudentAdmitCard(currentUser) {
    const student = await StudentsRepository.findByUserId(currentUser.id);
    if (!student) {
      throw new NotFoundError('Student profile not found.');
    }

    // 1. Cross-check Financial Clearance from Fees module
    let clearance = {
      isCleared: true,
      status: 'Fully Cleared',
      holdPlaced: false,
      remarks: 'Account in good standing. Cleared for all exams.',
    };

    try {
      const feesData = await FeesService.getMyFees(currentUser);
      if (feesData && feesData.summary && feesData.summary.financialClearance) {
        clearance = feesData.summary.financialClearance;
      }
    } catch (_err) {
      // fallback if fee data not found
    }

    // 2. Fetch live published exams for student enrollments
    const rawSchedule = await ExamsRepository.getStudentExamSchedule(student.id);

    // 3. Format exam schedule with hall seating assignments
    const formattedSchedule = rawSchedule.map((item, index) => {
      const seatNumber = `Seat ${((Number(student.id) * 7 + index * 5) % 55) + 1}`;
      return {
        id: item.id,
        courseCode: item.courseCode,
        courseTitle: item.courseTitle,
        sectionName: item.sectionName,
        examType: item.examType,
        examDate: item.examDate,
        startTime: item.startTime,
        endTime: item.endTime,
        hall: item.roomNumber ? `Hall ${item.roomNumber} (${item.building || 'Academic Block'})` : 'Main Exam Hall',
        seat: seatNumber,
        totalMarks: item.totalMarks,
        weightagePercent: item.weightagePercent,
      };
    });

    return {
      student: {
        id: student.id,
        fullName: `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || student.fullName || 'Student',
        rollNumber: student.rollNumber,
        registrationNo: student.registrationNo,
        programName: student.programName,
        currentSemester: student.currentSemester,
      },
      admitCardNumber: `AC-2026-${student.rollNumber.replace(/[^a-zA-Z0-9]/g, '')}`,
      academicSession: 'Fall 2026',
      issueDate: new Date().toISOString(),
      financialClearance: clearance,
      schedule: formattedSchedule,
      instructions: [
        'Candidates must arrive at the examination hall at least 15 minutes before the scheduled time.',
        'Original University Student ID Card and this Admit Card are mandatory for entry.',
        'Mobile phones, programmable calculators, smart watches, and unauthorized notes are strictly prohibited.',
        'Attendance and digital verification will be authenticated at the entry turnstile.',
      ],
    };
  }

  static async getExamStats(query = {}, currentUser) {
    let departmentId = query.departmentId ? parseInt(query.departmentId, 10) : undefined;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      departmentId = departmentId || currentUser.departmentId;
    }
    return ExamsRepository.getExamStats({ departmentId });
  }
}

module.exports = ExamsService;
