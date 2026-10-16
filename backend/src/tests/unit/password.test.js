const { hashPassword, comparePassword } = require('../../utils/password');

describe('Password Utilities', () => {
  const plain = 'StrongPass123!';

  it('should hash a password and verify correctly', async () => {
    const hash = await hashPassword(plain, 10);
    expect(typeof hash).toBe('string');
    expect(hash).not.toBe(plain);

    const matches = await comparePassword(plain, hash);
    expect(matches).toBe(true);
  });

  it('should return false for incorrect password', async () => {
    const hash = await hashPassword(plain, 10);
    const matches = await comparePassword('WrongPassword123!', hash);
    expect(matches).toBe(false);
  });
});
