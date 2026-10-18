const { ValidationError } = require('../errors/app-error');

/**
 * Joi Schema Validation Middleware
 * Validates request body, query params, and route parameters
 * @param {Object} schemas - { body?: JoiSchema, query?: JoiSchema, params?: JoiSchema }
 */
const validateRequest = (schemas = {}, defaultSegment = 'body') => {
  return (req, _res, next) => {
    // Support both { body: schema } and (schema, 'query' | 'body')
    let schemaMap = schemas;
    if (schemas && (schemas.isJoi || typeof schemas.validate === 'function')) {
      schemaMap = { [defaultSegment]: schemas };
    }

    const errorDetails = {};

    ['params', 'query', 'body'].forEach((segment) => {
      if (schemaMap && schemaMap[segment]) {
        const { error, value } = schemaMap[segment].validate(req[segment], {
          abortEarly: false,
          stripUnknown: true,
        });

        if (error) {
          error.details.forEach((item) => {
            const field = item.path.join('.');
            errorDetails[field] = item.message.replace(/['"]/g, '');
          });
        } else {
          // Replace with sanitized/validated values
          req[segment] = value;
        }
      }
    });

    if (Object.keys(errorDetails).length > 0) {
      throw new ValidationError('Invalid request parameters provided.', errorDetails);
    }

    next();
  };
};

module.exports = validateRequest;
