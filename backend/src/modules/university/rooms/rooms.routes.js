const express = require('express');
const RoomsController = require('./rooms.controller');
const authenticate = require('../../../middleware/authenticate');
const authorizeRole = require('../../../middleware/authorize-role');
const validateRequest = require('../../../middleware/validate-request');
const { ROLES } = require('../../../constants/roles');
const {
  createRoomSchema,
  updateRoomSchema,
  listRoomsQuerySchema,
} = require('./rooms.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validateRequest({ query: listRoomsQuerySchema }),
  RoomsController.getRooms
);

router.get('/:id', RoomsController.getRoomById);

router.post(
  '/',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: createRoomSchema }),
  RoomsController.createRoom
);

router.patch(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN, ROLES.DEPARTMENT_ADMIN),
  validateRequest({ body: updateRoomSchema }),
  RoomsController.updateRoom
);

router.delete(
  '/:id',
  authorizeRole(ROLES.SUPER_ADMIN),
  RoomsController.deleteRoom
);

module.exports = router;
