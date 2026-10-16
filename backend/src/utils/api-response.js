const { StatusCodes } = require('http-status-codes');

/**
 * Standard API Response Builder
 * Strictly complies with UniSmart AI Master Document Section 10.3
 */
class ApiResponse {
  /**
   * Send a successful JSON response
   * @param {import('express').Response} res
   * @param {*} data - Payload data
   * @param {number} statusCode - HTTP status code (default: 200 OK)
   * @param {Object} meta - Optional additional metadata
   */
  static success(res, data = {}, statusCode = StatusCodes.OK, meta = {}) {
    return res.status(statusCode).json({
      success: true,
      data,
      meta: {
        requestId: res.req?.id || null,
        timestamp: new Date().toISOString(),
        ...meta,
      },
    });
  }

  /**
   * Send a paginated JSON response
   * @param {import('express').Response} res
   * @param {Array} items - List of items for current page
   * @param {Object} pagination - { page, limit, totalItems, totalPages }
   * @param {number} statusCode
   */
  static paginated(res, items = [], pagination = {}, statusCode = StatusCodes.OK) {
    return res.status(statusCode).json({
      success: true,
      data: items,
      meta: {
        requestId: res.req?.id || null,
        timestamp: new Date().toISOString(),
        pagination: {
          page: Number(pagination.page) || 1,
          limit: Number(pagination.limit) || items.length,
          totalItems: Number(pagination.totalItems) || items.length,
          totalPages: Number(pagination.totalPages) || 1,
          hasNextPage: (Number(pagination.page) || 1) < (Number(pagination.totalPages) || 1),
          hasPrevPage: (Number(pagination.page) || 1) > 1,
        },
      },
    });
  }

  /**
   * Send an error response envelope
   * @param {import('express').Response} res
   * @param {string} code - Machine-readable error code
   * @param {string} message - Human-readable explanation
   * @param {number} statusCode - HTTP status code
   * @param {Object} details - Additional field errors or debug details
   */
  static error(res, code, message, statusCode = StatusCodes.INTERNAL_SERVER_ERROR, details = null) {
    const errorBody = {
      code,
      message,
    };

    if (details && Object.keys(details).length > 0) {
      errorBody.fields = details;
    }

    return res.status(statusCode).json({
      success: false,
      error: errorBody,
      meta: {
        requestId: res.req?.id || null,
        timestamp: new Date().toISOString(),
      },
    });
  }
}

module.exports = ApiResponse;
