const { StatusCodes } = require('http-status-codes');

/**
 * Standard API response envelope
 */
class ApiResponse {
  static success(res, data = null, message = 'Success', statusCode = StatusCodes.OK, meta = {}) {
    const response = {
      success: true,
      message,
      ...(data !== null && { data }),
      ...(Object.keys(meta).length > 0 && { meta }),
      requestId: res.req?.id,
    };
    return res.status(statusCode).json(response);
  }

  static created(res, data, message = 'Created successfully') {
    return ApiResponse.success(res, data, message, StatusCodes.CREATED);
  }

  static paginated(res, data, pagination, message = 'Success') {
    return ApiResponse.success(res, data, message, StatusCodes.OK, { pagination });
  }

  static error(res, message = 'Error', statusCode = StatusCodes.INTERNAL_SERVER_ERROR, errors = null) {
    const response = {
      success: false,
      message,
      ...(errors && { errors }),
      requestId: res.req?.id,
    };
    return res.status(statusCode).json(response);
  }
}

module.exports = ApiResponse;
