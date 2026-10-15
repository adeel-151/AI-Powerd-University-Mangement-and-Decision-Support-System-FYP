const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
const { pool } = require('./pool');
const logger = require('../config/logger');

/**
 * UniSmart AI - Automated Database Seeder Runner
 * Executes all seed fixtures in database/seeds in sequential order
 */
async function runSeeds() {
  const seedsDir = path.resolve(__dirname, '../../../database/seeds');

  if (!fs.existsSync(seedsDir)) {
    logger.error(`Seeds directory not found at: ${seedsDir}`);
    process.exit(1);
  }

  logger.info('Starting UniSmart AI Database Seeding...');
  const client = await pool.connect();

  try {
    const files = fs
      .readdirSync(seedsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    logger.info(`Discovered ${files.length} seed fixtures.`);

    for (const file of files) {
      const filePath = path.join(seedsDir, file);
      logger.info(`Seeding fixture: ${file}...`);
      const sql = fs.readFileSync(filePath, 'utf8');

      await client.query(sql);
      logger.info(`Successfully seeded: ${file}`);
    }

    logger.info('Database seeding completed successfully with baseline records!');
  } catch (err) {
    logger.error('Database seeding failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  runSeeds();
}

module.exports = { runSeeds };
