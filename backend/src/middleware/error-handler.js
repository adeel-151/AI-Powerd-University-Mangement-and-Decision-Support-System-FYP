const { StatusCodes } = require('http-status-codes');
const logger = require('../config/logger');
const ERROR_CODES = require('../errors/error-codes');

/**
 * Global Centralized Error Handler Middleware
 * Normalizes all error types into the standard UniSmart AI error envelope
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, _next) => {
  logger.error(`[${req.method}] ${req.originalUrl} - Error: ${err.message}`, {
    requestId: req.id,
    stack: err.stack,
    details: err.details || err.fields,
  });

  let statusCode = err.statusCode || StatusCodes.INTERNAL_SERVER_ERROR;
  let errorCode = err.errorCode || ERROR_CODES.INTERNAL_ERROR;
  let message = err.message || 'An unexpected internal error occurred';
  let fields = err.fields || null;

  // 1. Handle PostgreSQL Unique Constraint Violations (23505)
  if (err.code === '23505') {
    statusCode = StatusCodes.CONFLICT;
    errorCode = ERROR_CODES.CONFLICT;
    message = 'A record with duplicate unique identifier already exists.';
    if (err.detail) {
      fields = { database: err.detail };
    }
  }

  // 2. Handle PostgreSQL Foreign Key Violations (23503)
  else if (err.code === '23503') {
    statusCode = StatusCodes.BAD_REQUEST;
    errorCode = ERROR_CODES.BAD_REQUEST;
    message = 'Referenced entity does not exist or cannot be removed due to existing relations.';
    if (err.detail) {
      fields = { database: err.detail };
    }
  }

  // 3. Handle PostgreSQL Check Constraint Violations (23514)
  else if (err.code === '23514') {
    statusCode = StatusCodes.BAD_REQUEST;
    errorCode = ERROR_CODES.BAD_REQUEST;
    message = err.message || 'Data integrity check constraint failed.';
  }

  // 4. Handle JWT Errors
  else if (err.name === 'JsonWebTokenError') {
    statusCode = StatusCodes.UNAUTHORIZED;
    errorCode = ERROR_CODES.UNAUTHENTICATED;
    message = 'Invalid authentication token provided.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = StatusCodes.UNAUTHORIZED;
    errorCode = ERROR_CODES.UNAUTHENTICATED;
    message = 'Authentication token has expired. Please refresh your session.';
  }

  // 5. Handle Body Parsing Syntax Errors
  else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = StatusCodes.BAD_REQUEST;
    errorCode = ERROR_CODES.BAD_REQUEST;
    message = 'Malformed JSON body syntax.';
  }

  // Hide internal non-operational error details in production
  if (!err.isOperational && process.env.NODE_ENV === 'production' && statusCode === StatusCodes.INTERNAL_SERVER_ERROR) {
    message = 'An unexpected internal server error occurred.';
    fields = null;
  }

  const errorResponse = {
    code: errorCode,
    message,
  };

  if (fields && Object.keys(fields).length > 0) {
    errorResponse.fields = fields;
  }

  return res.status(statusCode).json({
    success: false,
    error: errorResponse,
    meta: {
      requestId: req.id || null,
      timestamp: new Date().toISOString(),
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
};

module.exports = errorHandler;
