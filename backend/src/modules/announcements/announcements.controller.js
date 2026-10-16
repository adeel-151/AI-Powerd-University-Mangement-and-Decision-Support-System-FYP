const AnnouncementsService = require('./announcements.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class AnnouncementsController {
  static listAnnouncements = asyncHandler(async (req, res) => {
    const result = await AnnouncementsService.listAnnouncements(req.query, req.user);
    return ApiResponse.paginated(res, result.announcements, result.pagination, 'Announcements retrieved successfully');
  });

  static getAnnouncementById = asyncHandler(async (req, res) => {
    const announcement = await AnnouncementsService.getAnnouncementById(req.params.id);
    return ApiResponse.success(res, announcement, 'Announcement details retrieved');
  });

  static createAnnouncement = asyncHandler(async (req, res) => {
    const announcement = await AnnouncementsService.createAnnouncement(req.body, req.user, req);
    return ApiResponse.created(res, announcement, 'Announcement published successfully');
  });

  static updateAnnouncement = asyncHandler(async (req, res) => {
    const announcement = await AnnouncementsService.updateAnnouncement(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, announcement, 'Announcement updated successfully');
  });

  static deleteAnnouncement = asyncHandler(async (req, res) => {
    const result = await AnnouncementsService.deleteAnnouncement(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Announcement removed successfully');
  });
}

module.exports = AnnouncementsController;
