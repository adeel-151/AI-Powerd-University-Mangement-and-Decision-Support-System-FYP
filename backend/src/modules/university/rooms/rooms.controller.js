const RoomsService = require('./rooms.service');
const ApiResponse = require('../../../utils/api-response');
const asyncHandler = require('../../../utils/async-handler');
const { StatusCodes } = require('http-status-codes');

class RoomsController {
  static getRooms = asyncHandler(async (req, res) => {
    const rooms = await RoomsService.getAllRooms(req.query);
    return ApiResponse.success(res, rooms, StatusCodes.OK);
  });

  static getRoomById = asyncHandler(async (req, res) => {
    const room = await RoomsService.getRoomById(req.params.id);
    return ApiResponse.success(res, room, StatusCodes.OK);
  });

  static createRoom = asyncHandler(async (req, res) => {
    const room = await RoomsService.createRoom(req.body, req.user?.id, req);
    return ApiResponse.success(res, room, StatusCodes.CREATED);
  });

  static updateRoom = asyncHandler(async (req, res) => {
    const room = await RoomsService.updateRoom(req.params.id, req.body, req.user?.id, req);
    return ApiResponse.success(res, room, StatusCodes.OK);
  });

  static deleteRoom = asyncHandler(async (req, res) => {
    const result = await RoomsService.deleteRoom(req.params.id, req.user?.id, req);
    return ApiResponse.success(res, result, StatusCodes.OK);
  });
}

module.exports = RoomsController;
