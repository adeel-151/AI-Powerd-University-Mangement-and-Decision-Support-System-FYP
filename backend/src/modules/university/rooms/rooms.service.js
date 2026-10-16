const RoomsRepository = require('./rooms.repository');
const { NotFoundError, ConflictError } = require('../../../errors/app-error');
const AuditService = require('../../../services/audit.service');

class RoomsService {
  static async getAllRooms(filters) {
    return RoomsRepository.listAll(filters);
  }

  static async getRoomById(id) {
    const room = await RoomsRepository.findById(id);
    if (!room) {
      throw new NotFoundError('Room');
    }
    return room;
  }

  static async createRoom(data, actorId = null, req = null) {
    const existing = await RoomsRepository.findByBuildingAndNumber(data.building, data.roomNumber);
    if (existing) {
      throw new ConflictError(
        `Room '${data.roomNumber}' already exists in building '${data.building}'.`
      );
    }

    const room = await RoomsRepository.create(data);

    await AuditService.log({
      actorId,
      action: 'ROOM_CREATE',
      entityName: 'rooms',
      entityId: room.id,
      newValues: room,
      req,
    });

    return room;
  }

  static async updateRoom(id, data, actorId = null, req = null) {
    const existing = await RoomsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Room');
    }

    const building = data.building || existing.building;
    const roomNumber = data.roomNumber || existing.roomNumber;

    if (
      (data.building && data.building !== existing.building) ||
      (data.roomNumber && data.roomNumber !== existing.roomNumber)
    ) {
      const conflict = await RoomsRepository.findByBuildingAndNumber(building, roomNumber);
      if (conflict && conflict.id !== parseInt(id, 10)) {
        throw new ConflictError(
          `Room '${roomNumber}' already exists in building '${building}'.`
        );
      }
    }

    const updated = await RoomsRepository.update(id, data);

    await AuditService.log({
      actorId,
      action: 'ROOM_UPDATE',
      entityName: 'rooms',
      entityId: id,
      oldValues: existing,
      newValues: updated,
      req,
    });

    return updated;
  }

  static async deleteRoom(id, actorId = null, req = null) {
    const existing = await RoomsRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Room');
    }

    await RoomsRepository.delete(id);

    await AuditService.log({
      actorId,
      action: 'ROOM_DELETE',
      entityName: 'rooms',
      entityId: id,
      oldValues: existing,
      req,
    });

    return { message: 'Room deleted successfully.' };
  }
}

module.exports = RoomsService;
