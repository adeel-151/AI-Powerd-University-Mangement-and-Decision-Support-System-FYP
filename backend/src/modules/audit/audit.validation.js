const Joi = require('joi');

const queryAuditLogSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  actorId: Joi.number().integer().positive(),
  action: Joi.string().trim(),
  entityName: Joi.string().trim(),
  dateFrom: Joi.date().iso(),
  dateTo: Joi.date().iso(),
});

module.exports = {
  queryAuditLogSchema,
};
