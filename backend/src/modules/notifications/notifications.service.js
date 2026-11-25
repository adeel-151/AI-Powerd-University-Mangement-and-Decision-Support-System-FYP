const NotificationsRepository = require('./notifications.repository');
const { NotFoundError } = require('../../errors/app-error');
const { sendToUser } = require('../../websocket');

class NotificationsService {
  static async listUserNotifications(userId, query) {
    const page = parseInt(query.page, 10) || 1;
    const limit = parseInt(query.limit, 10) || 20;
    const offset = (page - 1) * limit;

    const [notifications, total, unreadCount] = await Promise.all([
      NotificationsRepository.listForUser(userId, {
        limit,
        offset,
        isRead: query.isRead,
        type: query.type,
      }),
      NotificationsRepository.countForUser(userId, {
        isRead: query.isRead,
        type: query.type,
      }),
      NotificationsRepository.countUnreadForUser(userId),
    ]);

    return {
      unreadCount,
      notifications,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  static async markAsRead(id, userId) {
    const notification = await NotificationsRepository.markAsRead(id, userId);
    if (!notification) {
      throw new NotFoundError(`Notification with ID ${id} not found.`);
    }
    return notification;
  }

  static async markAllAsRead(userId) {
    return NotificationsRepository.markAllAsRead(userId);
  }

  static async createNotification(data, client) {
    const created = await NotificationsRepository.create(data, client);
    if (created && created.userId) {
      try {
        sendToUser(created.userId, 'notification', created);
      } catch (_err) {
        // Safe fallback: websocket push failure should never block DB transaction
      }
    }
    return created;
  }
}

module.exports = NotificationsService;
