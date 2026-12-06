const AnnouncementsRepository = require('./announcements.repository');
const AuditService = require('../../services/audit.service');
const { NotFoundError, AuthorizationError } = require('../../errors/app-error');
const { ROLES } = require('../../constants/roles');
const { broadcast, sendToRole, sendToDepartment } = require('../../websocket');

class AnnouncementsService {
  static async listAnnouncements(query, currentUser) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    let targetAudience = query.targetAudience;
    let includeAuthorId = null;
    if (!targetAudience && currentUser) {
      if (currentUser.roles.includes(ROLES.STUDENT)) {
        targetAudience = 'students';
      } else if (currentUser.roles.includes(ROLES.TEACHER)) {
        targetAudience = 'teachers';
        includeAuthorId = currentUser.id;
      }
    }

    const [announcements, total] = await Promise.all([
      AnnouncementsRepository.listAll({
        limit,
        offset,
        targetAudience,
        authorId: includeAuthorId,
        priority: query.priority,
        search: query.search,
        activeOnly: true,
      }),
      AnnouncementsRepository.countAll({
        targetAudience,
        authorId: includeAuthorId,
        priority: query.priority,
        search: query.search,
        activeOnly: true,
      }),
    ]);

    return {
      announcements,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async getAnnouncementById(id) {
    const announcement = await AnnouncementsRepository.findById(id);
    if (!announcement) {
      throw new NotFoundError(`Announcement with ID ${id} not found.`);
    }
    return announcement;
  }

  static async createAnnouncement(data, currentUser, req) {
    const created = await AnnouncementsRepository.create({
      authorId: currentUser.id,
      targetAudience: data.targetAudience,
      targetId: data.targetId,
      title: data.title,
      content: data.content,
      priority: data.priority,
      isPublished: data.isPublished,
      expiresAt: data.expiresAt,
    });

    await AuditService.log({
      userId: currentUser.id,
      action: 'ANNOUNCEMENT_PUBLISH',
      resource: 'announcements',
      resourceId: created.id,
      details: {
        title: data.title,
        targetAudience: data.targetAudience,
        priority: data.priority,
      },
      ipAddress: req ? req.ip : null,
      userAgent: req?.headers?.['user-agent'] || (typeof req?.get === 'function' ? req.get('user-agent') : null) || null,
    });

    const result = await AnnouncementsRepository.findById(created.id);

    try {
      if (data.targetAudience === 'all') {
        broadcast('announcement', result);
      } else if (data.targetAudience === 'students') {
        sendToRole(ROLES.STUDENT, 'announcement', result);
      } else if (data.targetAudience === 'teachers') {
        sendToRole(ROLES.TEACHER, 'announcement', result);
      } else if (data.targetAudience === 'departments' && data.targetId) {
        sendToDepartment(data.targetId, 'announcement', result);
      } else {
        broadcast('announcement', result);
      }
    } catch (_wsErr) {
      // Safe fallback
    }

    return result;
  }

  static async updateAnnouncement(id, data, currentUser, req) {
    const existing = await AnnouncementsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Announcement with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (existing.authorId !== currentUser.id) {
        throw new AuthorizationError('You can only modify announcements authored by you.');
      }
    }

    await AnnouncementsRepository.update(id, data);

    await AuditService.log({
      userId: currentUser.id,
      action: 'ANNOUNCEMENT_UPDATE',
      resource: 'announcements',
      resourceId: id,
      details: { updatedFields: Object.keys(data) },
      ipAddress: req ? req.ip : null,
      userAgent: req?.headers?.['user-agent'] || (typeof req?.get === 'function' ? req.get('user-agent') : null) || null,
    });

    return AnnouncementsRepository.findById(id);
  }

  static async deleteAnnouncement(id, currentUser, req) {
    const existing = await AnnouncementsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Announcement with ID ${id} not found.`);
    }

    if (
      currentUser &&
      currentUser.roles.includes(ROLES.TEACHER) &&
      !currentUser.roles.includes(ROLES.SUPER_ADMIN) &&
      !currentUser.roles.includes(ROLES.DEPARTMENT_ADMIN)
    ) {
      if (parseInt(existing.authorId, 10) !== parseInt(currentUser.id, 10)) {
        throw new AuthorizationError('You can only delete announcements authored by you.');
      }
    }

    await AnnouncementsRepository.delete(id);

    await AuditService.log({
      userId: currentUser.id,
      action: 'ANNOUNCEMENT_DELETE',
      resource: 'announcements',
      resourceId: id,
      details: { title: existing.title },
      ipAddress: req ? req.ip : null,
      userAgent: req?.headers?.['user-agent'] || (typeof req?.get === 'function' ? req.get('user-agent') : null) || null,
    });

    return { id };
  }
}

module.exports = AnnouncementsService;
