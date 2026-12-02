const AttendanceRepository = require('./attendance.repository');
const SectionsRepository = require('../university/sections/sections.repository');
const TeachersRepository = require('../teachers/teachers.repository');
const StudentsRepository = require('../students/students.repository');
const NotificationsService = require('../notifications/notifications.service');
const AuditService = require('../../services/audit.service');
const { SettingsService } = require('../system/settings.service');
const { sendToRole, sendToUsers } = require('../../websocket');
const { query } = require('../../database/pool');
const { withTransaction } = require('../../database/transaction');
const { NotFoundError, ConflictError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class AttendanceService {
  static async listSessions(query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [sessions, total] = await Promise.all([
      AttendanceRepository.listSessions({
        limit,
        offset,
        sectionId: query.sectionId,
        teacherId: query.teacherId,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
      }),
      AttendanceRepository.countSessions({
        sectionId: query.sectionId,
        teacherId: query.teacherId,
        dateFrom: query.dateFrom,
        dateTo: query.dateTo,
      }),
    ]);

    return {
      sessions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getSessionById(id) {
    const session = await AttendanceRepository.findSessionById(id);
    if (!session) {
      throw new NotFoundError(`Attendance session with ID ${id} not found.`);
    }

    const records = await AttendanceRepository.getSessionRecords(id);
    return {
      ...session,
      records,
    };
  }

  static async createSession(data, currentUser, req) {
    // 1. Verify section exists
    const section = await SectionsRepository.findById(data.sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${data.sectionId} not found.`);
    }

    // 2. Resolve teacher ID
    let teacherId = data.teacherId;
    if (!teacherId) {
      if (
        currentUser &&
        currentUser.roles.includes(ROLES.TEACHER) &&
        !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
        !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
      ) {
        const teacherProfile = await TeachersRepository.findByUserId(currentUser.id);
        if (!teacherProfile) {
          throw new NotFoundError('No faculty profile associated with authenticated account.');
        }
        teacherId = teacherProfile.id;
      } else {
        teacherId = section.teacherId;
      }
    }

    if (!teacherId) {
      throw new ValidationError('A designated teacher is required for conducting the attendance roll call.');
    }

    // Teacher authorization: ensure teacher is assigned to section or admin
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(section.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only create attendance roll call sessions for your assigned sections.');
      }
    }

    // 3. Check for existing session slot conflict
    const existing = await AttendanceRepository.findSessionBySlot(data.sectionId, data.sessionDate, data.slotNumber);
    if (existing) {
      throw new ConflictError(
        `An attendance session has already been recorded for section ${section.sectionName} on ${data.sessionDate} slot ${data.slotNumber}.`
      );
    }

    const session = await AttendanceRepository.createSession({
      sectionId: data.sectionId,
      teacherId,
      roomId: data.roomId,
      sessionDate: data.sessionDate,
      slotNumber: data.slotNumber,
      topicCovered: data.topicCovered,
      status: data.status || 'submitted',
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ATTENDANCE_SESSION_CREATE',
      resource: 'attendance_sessions',
      resourceId: session.id,
      details: {
        sectionId: data.sectionId,
        teacherId,
        sessionDate: data.sessionDate,
        slotNumber: data.slotNumber,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return AttendanceRepository.findSessionById(session.id);
  }

  static async updateSession(id, data, currentUser, req) {
    const existing = await AttendanceRepository.findSessionById(id);
    if (!existing) {
      throw new NotFoundError(`Attendance session with ID ${id} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(existing.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You can only modify attendance sessions for your assigned classes.');
      }
    }

    const updated = await AttendanceRepository.updateSession(id, data);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ATTENDANCE_SESSION_UPDATE',
      resource: 'attendance_sessions',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return updated;
  }

  static async deleteSession(id, currentUser, req) {
    const existing = await AttendanceRepository.findSessionById(id);
    if (!existing) {
      throw new NotFoundError(`Attendance session with ID ${id} not found.`);
    }

    // Admins only
    if (
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      throw new AuthorizationError('Only department or university administrators can delete attendance sessions.');
    }

    await AttendanceRepository.deleteSession(id);

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'ATTENDANCE_SESSION_DELETE',
      resource: 'attendance_sessions',
      resourceId: id,
      details: { sectionId: existing.sectionId, date: existing.sessionDate },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    return { id };
  }

  static async submitAttendanceRecords(sessionId, payload, currentUser, req) {
    const session = await AttendanceRepository.findSessionById(sessionId);
    if (!session) {
      throw new NotFoundError(`Attendance session with ID ${sessionId} not found.`);
    }

    // Teacher authorization
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (String(session.teacherUserId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to mark attendance for your assigned sections.');
      }
    }

    // Normalize payload: can be array of records or { records, status, amendmentReason }
    const records = Array.isArray(payload) ? payload : (payload.records || []);
    const newStatus = payload.status || (session.status === 'submitted' && payload.amendmentReason ? 'amended' : session.status || 'submitted');
    const amendmentReason = payload.amendmentReason || null;

    let savedRecords;
    await withTransaction(async (client) => {
      savedRecords = await AttendanceRepository.upsertAttendanceRecords(sessionId, records, client);
      if (newStatus !== session.status || amendmentReason) {
        await AttendanceRepository.updateSession(sessionId, { status: newStatus, amendmentReason }, client);
      }
    });

    const isCorrection = session.status === 'submitted' || Boolean(amendmentReason);
    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: isCorrection ? 'ATTENDANCE_CORRECTION' : 'ATTENDANCE_RECORDS_SUBMIT',
      resource: 'attendance_sessions',
      resourceId: sessionId,
      details: {
        totalRecorded: records.length,
        status: newStatus,
        amendmentReason: amendmentReason || 'Roll Call Submission',
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    // 4. Asynchronous Attendance Threshold Evaluation (reads configurable threshold from system_settings)
    try {
      const thresholdCfg = await SettingsService.getAttendanceThreshold();
      const summaryList = await AttendanceRepository.getSectionAttendanceSummary(
        session.sectionId,
        thresholdCfg.minimumPercentage
      );
      const sectionInfo = await SectionsRepository.findById(session.sectionId);
      const courseLabel = sectionInfo
        ? `${sectionInfo.courseCode || ''} (${sectionInfo.courseTitle || 'Course'})`
        : 'Course';

      for (const item of summaryList) {
        if (
          item.userId &&
          item.isLowAttendanceWarning &&
          Number(item.totalSessionsHeld) >= thresholdCfg.minimumSessionsForWarning
        ) {
          // Check if an alert was already generated in the last 24h
          const existingWarning = await query(
            `SELECT id FROM notifications 
             WHERE user_id = $1 AND type = 'attendance_warning' 
               AND created_at >= CURRENT_DATE - INTERVAL '1 day'`,
            [item.userId]
          );

          if (existingWarning.rows.length === 0) {
            await NotificationsService.createNotification({
              userId: item.userId,
              title: `Attendance Alert: ${item.attendancePercentage}% in ${sectionInfo?.courseCode || 'Section'}`,
              message: `Your attendance in ${courseLabel} is currently ${item.attendancePercentage}% (${item.absentCount} absences in ${item.totalSessionsHeld} sessions). Institutional policy requires at least ${thresholdCfg.minimumPercentage}% for final exam eligibility.`,
              type: 'attendance_warning',
              link: '/student/attendance',
            });
          }
        }
      }

      // Notify enrolled students and admin dashboards in real time
      const userIds = summaryList.map((i) => i.userId).filter(Boolean);
      if (userIds.length > 0) {
        sendToUsers(userIds, 'attendance_updated', {
          sessionId,
          sectionId: session.sectionId,
          status: newStatus,
        });
      }
      sendToRole(ROLES.SUPER_ADMIN, 'attendance_updated', {
        sessionId,
        sectionId: session.sectionId,
        status: newStatus,
      });
    } catch (_notifErr) {
      // Safe fallback: threshold alert evaluation should not block attendance records return
    }

    return savedRecords;
  }

  static async getSessionSheet(sessionId, _currentUser) {
    const sheet = await AttendanceRepository.getSessionSheet(sessionId);
    if (!sheet) {
      throw new NotFoundError(`Attendance session with ID ${sessionId} not found.`);
    }
    return sheet;
  }

  static async getDailySectionReport(sectionId, date, _currentUser) {
    const section = await SectionsRepository.findById(sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${sectionId} not found.`);
    }
    const report = await AttendanceRepository.getDailySectionReport(sectionId, date);
    return report;
  }

  static async getSectionAttendanceSummary(sectionId) {
    const section = await SectionsRepository.findById(sectionId);
    if (!section) {
      throw new NotFoundError(`Section with ID ${sectionId} not found.`);
    }
    const thresholdCfg = await SettingsService.getAttendanceThreshold();
    const summary = await AttendanceRepository.getSectionAttendanceSummary(
      sectionId,
      thresholdCfg.minimumPercentage
    );
    return {
      sectionId,
      sectionName: section.sectionName,
      courseCode: section.courseCode,
      courseTitle: section.courseTitle,
      thresholdPercentage: thresholdCfg.minimumPercentage,
      studentAttendance: summary,
    };
  }

  static async getStudentAttendanceSummary(studentId, sessionId, currentUser) {
    const student = await StudentsRepository.findById(studentId);
    if (!student) {
      throw new NotFoundError(`Student profile with ID ${studentId} not found.`);
    }

    // Role check for student
    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.TEACHER)
    ) {
      if (String(student.userId) !== String(currentUser.id)) {
        throw new AuthorizationError('You are only authorized to view your own attendance summary.');
      }
    }

    const thresholdCfg = await SettingsService.getAttendanceThreshold();
    const summary = await AttendanceRepository.getStudentAttendanceSummary(
      studentId,
      sessionId,
      thresholdCfg.minimumPercentage
    );
    return {
      studentId,
      studentName: student.fullName,
      rollNumber: student.rollNumber,
      thresholdPercentage: thresholdCfg.minimumPercentage,
      attendance: summary,
    };
  }
}

module.exports = AttendanceService;
