const Joi = require('joi');

const roomTypes = ['lecture_hall', 'lab', 'seminar_hall', 'auditorium', 'classroom'];

const createRoomSchema = Joi.object({
  roomNumber: Joi.string().trim().max(50).required().messages({
    'any.required': 'Room number is required (e.g. Lab-101)',
  }),
  building: Joi.string().trim().max(100).required().messages({
    'any.required': 'Building name is required',
  }),
  floor: Joi.number().integer().min(-2).max(50).default(1),
  capacity: Joi.number().integer().min(1).required().messages({
    'any.required': 'Room seating capacity is required',
  }),
  roomType: Joi.string().valid(...roomTypes).default('lecture_hall'),
  isActive: Joi.boolean().default(true),
});

const updateRoomSchema = Joi.object({
  roomNumber: Joi.string().trim().max(50).optional(),
  building: Joi.string().trim().max(100).optional(),
  floor: Joi.number().integer().min(-2).max(50).optional(),
  capacity: Joi.number().integer().min(1).optional(),
  roomType: Joi.string().valid(...roomTypes).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const listRoomsQuerySchema = Joi.object({
  building: Joi.string().trim().max(100).optional(),
  roomType: Joi.string().valid(...roomTypes).optional(),
  minCapacity: Joi.number().integer().min(1).optional(),
  isActive: Joi.boolean().optional(),
});

module.exports = {
  createRoomSchema,
  updateRoomSchema,
  listRoomsQuerySchema,
};
