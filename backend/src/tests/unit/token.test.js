const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} = require('../../utils/token');

describe('JWT Token Utilities', () => {
  const mockPayload = { id: 101, email: 'test.student@unismart.edu' };

  it('should generate a valid access token that decodes correctly', () => {
    const token = generateAccessToken(mockPayload);
    expect(typeof token).toBe('string');

    const decoded = verifyAccessToken(token);
    expect(decoded.id).toBe(mockPayload.id);
    expect(decoded.email).toBe(mockPayload.email);
    expect(decoded.exp).toBeDefined();
  });

  it('should generate a valid refresh token that decodes correctly', () => {
    const token = generateRefreshToken({ id: mockPayload.id });
    expect(typeof token).toBe('string');

    const decoded = verifyRefreshToken(token);
    expect(decoded.id).toBe(mockPayload.id);
    expect(decoded.exp).toBeDefined();
  });

  it('should throw an error when verifying an invalid token', () => {
    expect(() => verifyAccessToken('invalid.token.string')).toThrow();
  });
});
