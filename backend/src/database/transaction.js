const { pool } = require('./pool');
const logger = require('../config/logger');

/**
 * Execute multiple database operations within a safe ACID transaction block
 * Automatically commits on success and rolls back on failure
 * @param {Function} callback - Async function receiving (client)
 * @returns {Promise<*>} Result of callback execution
 */
const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    logger.error('Transaction rolled back due to error:', error);
    throw error;
  } finally {
    client.release();
  }
};

module.exports = { withTransaction };
