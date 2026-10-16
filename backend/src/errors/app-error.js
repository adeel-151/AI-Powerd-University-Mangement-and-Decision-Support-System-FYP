const { StatusCodes } = require('http-status-codes');
const ERROR_CODES = require('./error-codes');

/**
 * Base Application Error
 */
class AppError extends Error {
  constructor(message, statusCode = StatusCodes.INTERNAL_SERVER_ERROR, errorCode = ERROR_CODES.INTERNAL_ERROR, details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  constructor(message = 'Validation failed', fields = {}) {
    super(message, StatusCodes.UNPROCESSABLE_ENTITY, ERROR_CODES.VALIDATION_ERROR, fields);
    this.fields = fields;
  }
}

class AuthenticationError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, StatusCodes.UNAUTHORIZED, ERROR_CODES.UNAUTHENTICATED);
  }
}

class AuthorizationError extends AppError {
  constructor(message = 'Insufficient permissions to perform this action') {
    super(message, StatusCodes.FORBIDDEN, ERROR_CODES.UNAUTHORIZED);
  }
}

class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, StatusCodes.NOT_FOUND, ERROR_CODES.NOT_FOUND);
  }
}

class ConflictError extends AppError {
  constructor(message = 'Resource conflict detected') {
    super(message, StatusCodes.CONFLICT, ERROR_CODES.CONFLICT);
  }
}

class BadRequestError extends AppError {
  constructor(message = 'Bad request') {
    super(message, StatusCodes.BAD_REQUEST, ERROR_CODES.BAD_REQUEST);
  }
}

module.exports = {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  BadRequestError,
};
