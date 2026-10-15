const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { pool } = require('./pool');
const logger = require('../config/logger');

/**
 * UniSmart AI - Automated Database Migration Runner
 * Executes all SQL files in database/schema in sequential alphanumeric order
 */
async function runMigrations() {
  const schemaDir = path.resolve(__dirname, '../../../database/schema');

  if (!fs.existsSync(schemaDir)) {
    logger.error(`Schema directory not found at: ${schemaDir}`);
    process.exit(1);
  }

  logger.info('Starting UniSmart AI Database Migration...');
  const client = await pool.connect();

  try {
    // Read all .sql files in order, excluding the master file to prevent double-execution
    const files = fs
      .readdirSync(schemaDir)
      .filter((file) => file.endsWith('.sql') && file !== 'unismart_master_schema.sql')
      .sort();

    logger.info(`Discovered ${files.length} schema migration files.`);

    for (const file of files) {
      const filePath = path.join(schemaDir, file);
      logger.info(`Applying schema: ${file}...`);
      const sql = fs.readFileSync(filePath, 'utf8');

      await client.query('BEGIN');
      await client.query(sql);
      await client.query('COMMIT');
      logger.info(`Successfully applied: ${file}`);
    }

    logger.info('All database schema migrations applied successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    logger.error('Migration failed. Rolled back transaction:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  runMigrations();
}

module.exports = { runMigrations };
