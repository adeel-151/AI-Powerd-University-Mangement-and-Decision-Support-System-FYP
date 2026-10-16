const ApiResponse = require('../../utils/api-response');
const { ValidationError, AuthenticationError, NotFoundError } = require('../../errors/app-error');

describe('ApiResponse & AppError Utilities', () => {
  let mockRes;

  beforeEach(() => {
    mockRes = {
      req: { id: 'req-test-123' },
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  it('should format a standard success response', () => {
    ApiResponse.success(mockRes, { user: 'test' }, 200);

    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: { user: 'test' },
        meta: expect.objectContaining({
          requestId: 'req-test-123',
        }),
      })
    );
  });

  it('should format a paginated response with correct navigation flags', () => {
    const items = [{ id: 1 }, { id: 2 }];
    const pagination = { page: 1, limit: 2, totalItems: 10, totalPages: 5 };

    ApiResponse.paginated(mockRes, items, pagination);

    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        data: items,
        meta: expect.objectContaining({
          pagination: expect.objectContaining({
            page: 1,
            limit: 2,
            totalItems: 10,
            totalPages: 5,
            hasNextPage: true,
            hasPrevPage: false,
          }),
        }),
      })
    );
  });

  it('should construct ValidationError with fields', () => {
    const err = new ValidationError('Invalid inputs', { email: 'Email required' });
    expect(err.statusCode).toBe(422);
    expect(err.errorCode).toBe('VALIDATION_ERROR');
    expect(err.fields.email).toBe('Email required');
  });

  it('should construct AuthenticationError with 401 status', () => {
    const err = new AuthenticationError('Token required');
    expect(err.statusCode).toBe(401);
    expect(err.errorCode).toBe('UNAUTHENTICATED');
  });

  it('should construct NotFoundError with 404 status', () => {
    const err = new NotFoundError('Student');
    expect(err.statusCode).toBe(404);
    expect(err.errorCode).toBe('NOT_FOUND');
    expect(err.message).toBe('Student not found');
  });
});
