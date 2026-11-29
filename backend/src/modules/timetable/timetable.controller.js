const TimetableService = require('./timetable.service');
const ApiResponse = require('../../utils/api-response');
const asyncHandler = require('../../utils/async-handler');

class TimetableController {
  static listSlots = asyncHandler(async (req, res) => {
    const slots = await TimetableService.listSlots(req.query, req.user);
    return ApiResponse.success(res, slots, 'Timetable slots retrieved successfully');
  });

  static getSlotById = asyncHandler(async (req, res) => {
    const slot = await TimetableService.getSlotById(req.params.id);
    return ApiResponse.success(res, slot, 'Timetable slot retrieved successfully');
  });

  static createSlot = asyncHandler(async (req, res) => {
    const slot = await TimetableService.createSlot(req.body, req.user, req);
    return ApiResponse.created(res, slot, 'Timetable slot scheduled successfully');
  });

  static updateSlot = asyncHandler(async (req, res) => {
    const slot = await TimetableService.updateSlot(req.params.id, req.body, req.user, req);
    return ApiResponse.success(res, slot, 'Timetable slot updated successfully');
  });

  static deleteSlot = asyncHandler(async (req, res) => {
    const result = await TimetableService.deleteSlot(req.params.id, req.user, req);
    return ApiResponse.success(res, result, 'Timetable slot removed successfully');
  });

  static getWeeklySchedule = asyncHandler(async (req, res) => {
    const weekly = await TimetableService.getWeeklySchedule(req.query, req.user);
    return ApiResponse.success(res, weekly, 'Weekly timetable schedule retrieved successfully');
  });

  static checkCollision = asyncHandler(async (req, res) => {
    const check = await TimetableService.checkCollision(req.body);
    return ApiResponse.success(res, check, 'Collision check performed successfully');
  });

  static autoGenerateTimetable = asyncHandler(async (req, res) => {
    const result = await TimetableService.autoGenerateTimetable(req.body, req.user, req);
    return ApiResponse.success(res, result, 'Timetable auto-generation executed successfully');
  });

  static approveTimetable = asyncHandler(async (req, res) => {
    const result = await TimetableService.approveTimetable(req.body, req.user, req);
    return ApiResponse.success(res, result, 'Timetable draft slots approval processed successfully');
  });
}

module.exports = TimetableController;
