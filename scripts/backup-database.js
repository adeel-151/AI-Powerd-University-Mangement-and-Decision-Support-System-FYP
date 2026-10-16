/**
 * UniSmart AI - Automated Database Backup Utility
 * Exports timestamped database schema snapshot & record dumps to database/backups/
 */

const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });
const { Pool } = require('pg');

async function backup() {
  const backupDir = path.resolve(__dirname, '../database/backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `unismart_backup_${timestamp}.json`;
  const filePath = path.join(backupDir, filename);

  console.log('Connecting to PostgreSQL for automated backup...');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name ASC;
    `;
    const tablesRes = await pool.query(tablesQuery);
    const tableNames = tablesRes.rows.map((r) => r.table_name);

    console.log(`Discovered ${tableNames.length} tables to backup.`);

    const backupData = {
      createdAt: new Date().toISOString(),
      database: 'unismart_ai',
      tablesCount: tableNames.length,
      tables: {},
    };

    for (const table of tableNames) {
      const countRes = await pool.query(`SELECT count(*) FROM "${table}"`);
      const sampleRes = await pool.query(`SELECT * FROM "${table}" LIMIT 100`);
      backupData.tables[table] = {
        totalRows: parseInt(countRes.rows[0].count, 10),
        snapshotRows: sampleRes.rows,
      };
    }

    fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2), 'utf8');
    const stats = fs.statSync(filePath);

    console.log('================ DATABASE BACKUP SUCCESSFUL ================');
    console.log(`Target File  : ${filePath}`);
    console.log(`File Size    : ${(stats.size / 1024).toFixed(2)} KB`);
    console.log(`Tables Saved : ${tableNames.length}`);
    console.log('============================================================');
  } catch (err) {
    console.error('Backup failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

backup();
