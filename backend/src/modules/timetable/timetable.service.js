const TimetableRepository = require('./timetable.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const RoomsRepository = require('../university/rooms/rooms.repository');
const StudentsRepository = require('../students/students.repository');
const TeachersRepository = require('../teachers/teachers.repository');
const AuditService = require('../../services/audit.service');
const { broadcast, sendToRole } = require('../../websocket');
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

    const isStudentOnly =
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER);

    return TimetableRepository.listSlots({
      sectionId: query.sectionId,
      roomId: query.roomId,
      teacherId,
      dayOfWeek: query.dayOfWeek,
      departmentId: query.departmentId,
      sessionId: query.sessionId,
      studentId,
      approvalStatus: query.approvalStatus,
      includeDrafts: !isStudentOnly,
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

    await TimetableRepository.updateSlot(id, data);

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
    let departmentId = query.departmentId;

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      departmentId = currentUser.departmentId || departmentId;
    }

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

    const isStudentOnly =
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER);

    const rawSlots = await TimetableRepository.getWeeklySchedule({
      sectionId: query.sectionId,
      roomId: query.roomId,
      teacherId: query.teacherId,
      studentId,
      departmentId,
      includeDrafts: !isStudentOnly,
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

  static async checkCollision({ sectionId, roomId, dayOfWeek, startTime, endTime, excludeSlotId }) {
    const section = await SectionsRepository.findById(sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${sectionId} not found.`);
    }

    const collisions = await TimetableRepository.findCollisions({
      roomId,
      teacherId: section.teacherId,
      sectionId,
      dayOfWeek,
      startTime,
      endTime,
      excludeSlotId,
    });

    return {
      hasCollision: collisions.length > 0,
      collisions,
      message: collisions.length > 0 ? collisions.map((c) => c.message).join(' | ') : 'No conflicts detected. Slot is completely free and available.',
    };
  }

  static async autoGenerateTimetable({ departmentId, sessionId, mode = 'commit', days, maxSections = 20 } = {}, currentUser, req) {
    let targetDeptId = departmentId;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      targetDeptId = currentUser.departmentId;
    }

    const unscheduledSections = await TimetableRepository.getUnscheduledSections({
      departmentId: targetDeptId,
      sessionId,
      limit: maxSections,
    });

    if (unscheduledSections.length === 0) {
      return {
        summary: {
          totalCandidateSections: 0,
          scheduledCount: 0,
          skippedCount: 0,
          mode,
          collisionFreeRate: '100%',
        },
        scheduled: [],
        skipped: [],
        message: 'All matching sections already have lecture slots scheduled in timetable.',
      };
    }

    const rooms = await TimetableRepository.getAvailableRooms({ minCapacity: 30 });
    if (rooms.length === 0) {
      throw new ConflictError('No lecture rooms or facilities available in university database.');
    }

    const schedulingDays = Array.isArray(days) && days.length > 0
      ? days
      : ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];

    const periods = [
      { startTime: '08:30:00', endTime: '10:00:00' },
      { startTime: '10:15:00', endTime: '11:45:00' },
      { startTime: '12:00:00', endTime: '13:30:00' },
      { startTime: '14:00:00', endTime: '15:30:00' },
      { startTime: '15:45:00', endTime: '17:15:00' },
    ];

    const scheduled = [];
    const skipped = [];
    const proposedSlots = [];
    const inFlightBookings = [];

    for (const sec of unscheduledSections) {
      let isAssigned = false;

      outerLoop:
      for (const day of schedulingDays) {
        for (const period of periods) {
          for (const room of rooms) {
            if (Number(room.capacity) < Number(sec.maxCapacity || 40)) continue;

            const inFlightClash = inFlightBookings.some((b) => {
              if (b.dayOfWeek !== day) return false;
              const overlap = period.startTime < b.endTime && period.endTime > b.startTime;
              if (!overlap) return false;
              if (Number(b.roomId) === Number(room.id)) return true;
              if (sec.teacherId && Number(b.teacherId) === Number(sec.teacherId)) return true;
              if (Number(b.sectionId) === Number(sec.id)) return true;
              return false;
            });

            if (inFlightClash) continue;

            const dbCollisions = await TimetableRepository.findCollisions({
              roomId: room.id,
              teacherId: sec.teacherId,
              sectionId: sec.id,
              dayOfWeek: day,
              startTime: period.startTime,
              endTime: period.endTime,
            });

            if (dbCollisions.length === 0) {
              const allocation = {
                sectionId: sec.id,
                courseCode: sec.courseCode,
                courseTitle: sec.courseTitle,
                sectionName: sec.sectionName,
                departmentName: sec.departmentName,
                departmentCode: sec.departmentCode,
                teacherId: sec.teacherId,
                teacherName: sec.teacherName,
                roomId: room.id,
                roomNumber: room.roomNumber,
                building: room.building,
                dayOfWeek: day,
                startTime: period.startTime,
                endTime: period.endTime,
              };

              inFlightBookings.push(allocation);
              proposedSlots.push({
                sectionId: sec.id,
                roomId: room.id,
                dayOfWeek: day,
                startTime: period.startTime,
                endTime: period.endTime,
              });
              scheduled.push(allocation);
              isAssigned = true;
              break outerLoop;
            }
          }
        }
      }

      if (!isAssigned) {
        skipped.push({
          sectionId: sec.id,
          courseCode: sec.courseCode,
          courseTitle: sec.courseTitle,
          sectionName: sec.sectionName,
          reason: 'No conflict-free room/slot combination available matching room capacity constraints.',
        });
      }
    }

    let savedSlots = [];
    if ((mode === 'commit' || mode === 'draft') && proposedSlots.length > 0) {
      const targetApprovalStatus = mode === 'draft' ? 'draft' : 'approved';
      savedSlots = await TimetableRepository.bulkCreateSlots(
        proposedSlots.map((s) => ({ ...s, approvalStatus: targetApprovalStatus })),
        null,
        targetApprovalStatus
      );

      await AuditService.log({
        userId: currentUser ? currentUser.id : null,
        action: mode === 'draft' ? 'TIMETABLE_DRAFT_GENERATE' : 'TIMETABLE_AUTO_GENERATE',
        resource: 'timetable_slots',
        resourceId: null,
        details: {
          scheduledCount: scheduled.length,
          skippedCount: skipped.length,
          approvalStatus: targetApprovalStatus,
          departmentId: targetDeptId,
          sessionId,
        },
        ipAddress: req ? req.ip : null,
        userAgent: req ? req.headers['user-agent'] : null,
      });
    }

    return {
      summary: {
        totalCandidateSections: unscheduledSections.length,
        scheduledCount: scheduled.length,
        skippedCount: skipped.length,
        mode,
        approvalStatus: mode === 'draft' ? 'draft' : mode === 'commit' ? 'approved' : 'preview',
        collisionFreeRate: '100%',
      },
      savedSlotIds: savedSlots.map((s) => s.id),
      scheduled,
      skipped,
    };
  }

  static async approveTimetable({ slotIds, departmentId, sessionId, approvalStatus = 'approved' } = {}, currentUser, req) {
    let targetDeptId = departmentId || null;
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      targetDeptId = currentUser.departmentId;
    }

    const updated = await TimetableRepository.approveSlots({
      slotIds,
      departmentId: targetDeptId,
      sessionId: sessionId || null,
      approvalStatus,
      approvedBy: currentUser?.id || null,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: approvalStatus === 'approved' ? 'TIMETABLE_APPROVE_BATCH' : 'TIMETABLE_REJECT_BATCH',
      resource: 'timetable_slots',
      resourceId: null,
      details: {
        approvalStatus,
        affectedCount: updated.length,
        departmentId: targetDeptId,
        sessionId,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    try {
      if (approvalStatus === 'approved') {
        broadcast('timetable_updated', {
          action: 'approved',
          updatedCount: updated.length,
          departmentId: targetDeptId,
        });
      } else {
        sendToRole(ROLES.SUPER_ADMIN, 'timetable_updated', {
          action: approvalStatus,
          updatedCount: updated.length,
          departmentId: targetDeptId,
        });
      }
    } catch (_wsErr) {
      // Non-blocking WS emit
    }

    return {
      updatedCount: updated.length,
      approvalStatus,
      updatedSlots: updated,
    };
  }
}

module.exports = TimetableService;
