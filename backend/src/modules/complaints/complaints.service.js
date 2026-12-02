const ComplaintsRepository = require('./complaints.repository');
const StudentsRepository = require('../students/students.repository');
const NotificationsService = require('../notifications/notifications.service');
const AiService = require('../ai/ai.service');
const AuditService = require('../../services/audit.service');
const { sendToUser, sendToRole, sendToDepartment } = require('../../websocket');
const { NotFoundError, AuthorizationError, ValidationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');

class ComplaintsService {
  static async listComplaints(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let targetStudentId = query.studentId;

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      const student = await StudentsRepository.findByUserId(currentUser.id);
      if (!student) {
        throw new NotFoundError('No student profile associated with authenticated account.');
      }
      targetStudentId = student.id;
    }

    const [complaints, total] = await Promise.all([
      ComplaintsRepository.listAll({
        limit,
        offset,
        status: query.status,
        category: query.category,
        priority: query.priority,
        departmentId: query.departmentId,
        studentId: targetStudentId,
        assignedTo: query.assignedTo,
        search: query.search,
      }),
      ComplaintsRepository.countAll({
        status: query.status,
        category: query.category,
        priority: query.priority,
        departmentId: query.departmentId,
        studentId: targetStudentId,
        assignedTo: query.assignedTo,
        search: query.search,
      }),
    ]);

    return {
      complaints,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getComplaintById(id, currentUser) {
    const complaint = await ComplaintsRepository.findById(id);
    if (!complaint) {
      throw new NotFoundError(`Grievance ticket with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.STUDENT) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (complaint.studentUserId !== currentUser.id) {
        throw new AuthorizationError('You are only authorized to view your own grievance tickets.');
      }
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (complaint.departmentId && Number(complaint.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('Access denied: You are only authorized to view grievance tickets within your assigned department.');
      }
    }

    const history = await ComplaintsRepository.getStatusHistory(id);

    return {
      ...complaint,
      statusHistory: history,
    };
  }

  static async createComplaint(data, currentUser, req) {
    let studentId = data.studentId;

    if (
      !studentId ||
      (currentUser && currentUser.roles.includes(ROLES.STUDENT))
    ) {
      const studentProfile = await StudentsRepository.findByUserId(currentUser.id);
      if (!studentProfile) {
        throw new NotFoundError('No student profile found for authenticated account.');
      }
      studentId = studentProfile.id;
    }

    // AI Automated Grievance Triage Analysis (NLP sentiment, urgency & priority)
    let predictedCategory = data.category;
    let urgencyScore = 0.5;
    let priority = data.priority || 'medium';

    try {
      const triage = await AiService.triageComplaint({
        title: data.title,
        description: data.description,
      });

      if (triage) {
        if (triage.predictedCategory && triage.predictedCategory !== 'other') {
          predictedCategory = triage.predictedCategory;
        }
        if (typeof triage.urgencyScore === 'number') {
          urgencyScore = Math.min(Math.max(triage.urgencyScore, 0.0), 1.0);
        }
        if (!data.priority && triage.priority) {
          priority = triage.priority;
        }
      }
    } catch {
      // In case of microservice timeout or error, preserve user inputs safely
    }

    const complaint = await ComplaintsRepository.create({
      studentId,
      departmentId: data.departmentId,
      category: data.category,
      title: data.title,
      description: data.description,
      location: data.location,
      evidenceUrl: data.evidenceUrl,
      priority,
      aiPredictedCategory: predictedCategory,
      aiUrgencyScore: urgencyScore,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'COMPLAINT_SUBMIT',
      resource: 'complaints',
      resourceId: complaint.id,
      details: {
        studentId,
        category: data.category,
        priority,
        location: data.location || null,
        hasEvidence: Boolean(data.evidenceUrl),
        predictedCategory,
        urgencyScore,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    const createdComplaint = await ComplaintsRepository.findById(complaint.id);

    try {
      sendToRole(ROLES.SUPER_ADMIN, 'complaint_new', createdComplaint);
      if (createdComplaint?.departmentId) {
        sendToDepartment(createdComplaint.departmentId, 'complaint_new', createdComplaint);
      }
    } catch (_wsErr) {
      // Safe fallback
    }

    return createdComplaint;
  }

  static async updateStatus(id, updateData, currentUser, req) {
    const existing = await ComplaintsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Grievance ticket with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      if (existing.departmentId && Number(existing.departmentId) !== Number(currentUser.departmentId)) {
        throw new AuthorizationError('Access denied: You are only authorized to manage grievance tickets within your assigned department.');
      }
    }

    await ComplaintsRepository.updateStatus(id, {
      status: updateData.status,
      category: updateData.category,
      priority: updateData.priority,
      assignedTo: updateData.assignedTo !== undefined ? updateData.assignedTo : existing.assignedTo,
      resolutionNotes: updateData.resolutionNotes !== undefined ? updateData.resolutionNotes : existing.resolutionNotes,
    });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'COMPLAINT_STATUS_UPDATE',
      resource: 'complaints',
      resourceId: id,
      details: {
        oldStatus: existing.status,
        newStatus: updateData.status,
        oldCategory: existing.category,
        newCategory: updateData.category || existing.category,
        oldPriority: existing.priority,
        newPriority: updateData.priority || existing.priority,
        assignedTo: updateData.assignedTo,
        resolutionNotes: updateData.resolutionNotes,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    // Notify the student regarding grievance status change
    try {
      const studentProfile = await StudentsRepository.findById(existing.studentId);
      if (studentProfile && studentProfile.userId) {
        await NotificationsService.createNotification({
          userId: studentProfile.userId,
          title: `Grievance Status: ${updateData.status.toUpperCase()}`,
          message: `Your grievance ticket #${existing.id} ("${existing.title}") has been marked as ${updateData.status.toUpperCase()}.${updateData.resolutionNotes ? ' Note: ' + updateData.resolutionNotes : ''}`,
          type: 'complaint_update',
          link: '/student/complaints',
        });
      }
    } catch (_notifErr) {
      // Safe fallback
    }

    const updatedTicket = await ComplaintsRepository.findById(id);

    try {
      if (existing.studentUserId) {
        sendToUser(existing.studentUserId, 'complaint_updated', updatedTicket);
      }
      sendToRole(ROLES.SUPER_ADMIN, 'complaint_updated', updatedTicket);
      if (existing.departmentId) {
        sendToDepartment(existing.departmentId, 'complaint_updated', updatedTicket);
      }
    } catch (_wsErr) {
      // Non-blocking WS emit
    }

    return updatedTicket;
  }

  static async submitFeedback(id, { rating, comment }, currentUser, req) {
    const existing = await ComplaintsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Grievance ticket with ID ${id} not found.`);
    }

    const isSuperAdmin = currentUser?.roles?.includes(ROLES.SUPER_ADMIN);
    if (!isSuperAdmin && String(existing.studentUserId) !== String(currentUser.id)) {
      throw new AuthorizationError('Only the grievance submitter can submit resolution feedback.');
    }

    if (!['resolved', 'closed'].includes(existing.status)) {
      throw new ValidationError('Resolution feedback can only be submitted after the complaint is resolved or closed.');
    }

    await ComplaintsRepository.submitFeedback(id, { rating, comment });

    await AuditService.log({
      userId: currentUser ? currentUser.id : null,
      action: 'COMPLAINT_FEEDBACK_SUBMITTED',
      resource: 'complaints',
      resourceId: id,
      details: { rating, comment: comment || null },
      ipAddress: req ? req.ip : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });

    const updatedTicket = await ComplaintsRepository.findById(id);

    try {
      if (existing.studentUserId) {
        sendToUser(existing.studentUserId, 'complaint_updated', updatedTicket);
      }
      sendToRole(ROLES.SUPER_ADMIN, 'complaint_updated', updatedTicket);
      if (existing.departmentId) {
        sendToDepartment(existing.departmentId, 'complaint_updated', updatedTicket);
      }
    } catch (_wsErr) {
      // Non-blocking WS emit
    }

    return updatedTicket;
  }

  static async getSummaryStats(currentUser) {
    let departmentId = null;
    if (
      currentUser &&
      currentUser.roles &&
      currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN)
    ) {
      departmentId = currentUser.departmentId || null;
    }
    return ComplaintsRepository.getSummaryStats(departmentId);
  }
}

module.exports = ComplaintsService;
