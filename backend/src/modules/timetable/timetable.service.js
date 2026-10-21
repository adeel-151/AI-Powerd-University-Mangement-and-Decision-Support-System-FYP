const TimetableRepository = require('./timetable.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const RoomsRepository = require('../university/rooms/rooms.repository');
const StudentsRepository = require('../students/students.repository');
const TeachersRepository = require('../teachers/teachers.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError, ConflictError, ValidationError, AuthorizationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class TimetableService {
  static async listSlots(query, currentUser) {
    let studentId = query.studentId;
    let teacherId = query.teacherId;

    // If authenticated user is a student, automatically enforce their own student profile ID
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      const studentProfile = await StudentsRepository.findByUserId(currentUser.id);
      if (studentProfile) {
        studentId = studentProfile.id;
      }
    }

    // If authenticated user is a teacher, automatically enforce their own teacher profile ID
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      const teacherProfile = await TeachersRepository.findByUserId(currentUser.id);
      if (teacherProfile) {
        teacherId = teacherProfile.id;
      }
    }

    return TimetableRepository.listSlots({
      sectionId: query.sectionId,
      roomId: query.roomId,
      teacherId,
      dayOfWeek: query.dayOfWeek,
      departmentId: query.departmentId,
      sessionId: query.sessionId,
      studentId,
    });
  }

  static async getSlotById(id) {
    const slot = await TimetableRepository.findById(id);
    if (!slot) {
      throw new NotFoundError(`Timetable slot with ID ${id} not found.`);
    }
    return slot;
  }

  static async createSlot(data, currentUser, req) {
    // 1. Validate section exists
    const section = await SectionsRepository.findById(data.sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${data.sectionId} not found.`);
    }

    // Boundary check for Department Admins
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (Number(section.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('You are only authorized to schedule timetable slots for courses within your assigned department.');
      }
    }

    // 2. Validate room exists
    const room = await RoomsRepository.findById(data.roomId);
    if (!room) {
      throw new NotFoundError(`Room with ID ${data.roomId} not found.`);
    }

    // 3. Validate start and end times
    if (data.endTime <= data.startTime) {
      throw new ValidationError('Slot end time must be later than slot start time.');
    }

    // 4. Check for room, teacher, and section schedule collisions
    const collisions = await TimetableRepository.findCollisions({
      roomId: data.roomId,
      teacherId: section.teacherId,
      sectionId: data.sectionId,
      dayOfWeek: data.dayOfWeek,
      startTime: data.startTime,
      endTime: data.endTime,
    });

    if (collisions.length > 0) {
      const errorMsg = collisions.map((c) => c.message).join(' | ');
      throw new ConflictError(`Scheduling conflict: ${errorMsg}`);
    }

    // 5. Create slot
    const slot = await TimetableRepository.createSlot(data);

    // 6. Audit log
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TIMETABLE_SLOT_CREATE',
      resource: 'timetable_slots',
      resourceId: slot.id,
      details: {
        sectionId: data.sectionId,
        roomId: data.roomId,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return TimetableRepository.findById(slot.id);
  }

  static async updateSlot(id, data, currentUser, req) {
    const existing = await TimetableRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Timetable slot with ID ${id} not found.`);
    }

    // Boundary check for Department Admins
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (Number(existing.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('You are only authorized to update timetable slots for courses within your assigned department.');
      }
    }

    const roomId = data.roomId || existing.roomId;
    const dayOfWeek = data.dayOfWeek || existing.dayOfWeek;
    const startTime = data.startTime || existing.startTime;
    const endTime = data.endTime || existing.endTime;

    if (endTime <= startTime) {
      throw new ValidationError('Slot end time must be later than slot start time.');
    }

    if (data.roomId) {
      const room = await RoomsRepository.findById(data.roomId);
      if (!room) {
        throw new NotFoundError(`Room with ID ${data.roomId} not found.`);
      }
    }

    const collisions = await TimetableRepository.findCollisions({
      roomId,
      teacherId: existing.teacherId,
      sectionId: existing.sectionId,
      dayOfWeek,
      startTime,
      endTime,
      excludeSlotId: id,
    });

    if (collisions.length > 0) {
      const errorMsg = collisions.map((c) => c.message).join(' | ');
      throw new ConflictError(`Scheduling conflict: ${errorMsg}`);
    }

    const updated = await TimetableRepository.updateSlot(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TIMETABLE_SLOT_UPDATE',
      resource: 'timetable_slots',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return TimetableRepository.findById(id);
  }

  static async deleteSlot(id, currentUser, req) {
    const existing = await TimetableRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Timetable slot with ID ${id} not found.`);
    }

    // Boundary check for Department Admins
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (Number(existing.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('You are only authorized to delete timetable slots for courses within your assigned department.');
      }
    }

    await TimetableRepository.deleteSlot(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'TIMETABLE_SLOT_DELETE',
      resource: 'timetable_slots',
      resourceId: id,
      details: {
        sectionId: existing.sectionId,
        dayOfWeek: existing.dayOfWeek,
        startTime: existing.startTime,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }

  static async getWeeklySchedule(query, currentUser) {
    let studentId = query.studentId;

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      const studentProfile = await StudentsRepository.findByUserId(currentUser.id);
      if (!studentProfile) {
        throw new NotFoundError('No student profile associated with authenticated account.');
      }
      studentId = studentProfile.id;
    }

    const rawSlots = await TimetableRepository.getWeeklySchedule({
      sectionId: query.sectionId,
      roomId: query.roomId,
      teacherId: query.teacherId,
      studentId,
    });

    // Group slots cleanly by day of week
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const grid = {};
    for (const d of days) {
      grid[d] = [];
    }

    for (const slot of rawSlots) {
      if (grid[slot.dayOfWeek]) {
        grid[slot.dayOfWeek].push(slot);
      }
    }

    return {
      totalSlots: rawSlots.length,
      schedule: grid,
    };
  }
}

module.exports = TimetableService;
