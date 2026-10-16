const NotificationsService = require('./notifications.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class NotificationsController {
  static listNotifications = asyncHandler(async (req, res) => {
    const result = await NotificationsService.listUserNotifications(req.user.id, req.query);
    return ApiResponse.paginated(
      res,
      result.notifications,
      { ...result.pagination, unreadCount: result.unreadCount },
      'User notifications retrieved successfully'
    );
  });

  static markAsRead = asyncHandler(async (req, res) => {
    const notification = await NotificationsService.markAsRead(req.params.id, req.user.id);
    return ApiResponse.success(res, notification, 'Notification marked as read');
  });

  static markAllAsRead = asyncHandler(async (req, res) => {
    const result = await NotificationsService.markAllAsRead(req.user.id);
    return ApiResponse.success(res, result, 'All notifications marked as read');
  });

  static sendNotification = asyncHandler(async (req, res) => {
    const notification = await NotificationsService.createNotification(req.body);
    return ApiResponse.created(res, notification, 'Notification dispatched successfully');
  });
}

module.exports = NotificationsController;
