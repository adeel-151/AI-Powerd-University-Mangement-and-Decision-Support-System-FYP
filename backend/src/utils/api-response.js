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
   * @param {Object} pagination - { page, limit, total, totalItems, totalPages }
   * @param {string|number} [messageOrStatusCode=StatusCodes.OK]
   * @param {number} [statusCode=StatusCodes.OK]
   */
  static paginated(res, items = [], pagination = {}, messageOrStatusCode = StatusCodes.OK, statusCode = StatusCodes.OK) {
    let message = 'Items retrieved successfully';
    let code = StatusCodes.OK;

    if (typeof messageOrStatusCode === 'number') {
      code = messageOrStatusCode;
    } else if (typeof messageOrStatusCode === 'string') {
      message = messageOrStatusCode;
      if (typeof statusCode === 'number') {
        code = statusCode;
      }
    }

    const total = Number(pagination.total || pagination.totalItems) || items.length;
    const pageNum = Number(pagination.page) || 1;
    const limitNum = Number(pagination.limit) || items.length;
    const totalPagesNum = Number(pagination.totalPages) || (limitNum > 0 ? Math.ceil(total / limitNum) : 1);

    const paginationMeta = {
      page: pageNum,
      limit: limitNum,
      total,
      totalItems: total,
      totalPages: totalPagesNum,
      hasNextPage: pageNum < totalPagesNum,
      hasPrevPage: pageNum > 1,
    };

    return res.status(code).json({
      success: true,
      message,
      data: items,
      pagination: paginationMeta,
      meta: {
        requestId: res.req?.id || null,
        timestamp: new Date().toISOString(),
        pagination: paginationMeta,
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
