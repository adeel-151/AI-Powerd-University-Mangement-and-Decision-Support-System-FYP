const bcrypt = require('bcryptjs');

/**
 * Hash a plain text password with bcrypt
 * @param {string} password - Plain text password
 * @param {number} workFactor - Salt rounds (min 10 as per FR-AUTH-03)
 * @returns {Promise<string>} BCRYPT hashed password
 */
const hashPassword = async (password, workFactor = 10) => {
  const salt = await bcrypt.genSalt(workFactor);
  return bcrypt.hash(password, salt);
};

/**
 * Compare plain text password with stored bcrypt hash
 * @param {string} candidatePassword - Submitted plain password
 * @param {string} hashedPassword - Stored hash
 * @returns {Promise<boolean>} Match result
 */
const comparePassword = async (candidatePassword, hashedPassword) => {
  return bcrypt.compare(candidatePassword, hashedPassword);
};

module.exports = {
  hashPassword,
  comparePassword,
};
