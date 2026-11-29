/**
 * UniSmart AI - Database Restore Utility
 * Restores a JSON snapshot from database/backups/ inside an atomic PostgreSQL transaction.
 * Usage: node scripts/restore-database.js <filename.json> [--replace]
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../backend/.env') });

const BackupService = require('../backend/src/modules/system/backup.service');
const { pool } = require('../backend/src/database/pool');

async function main() {
  const args = process.argv.slice(2);
  const replace = args.includes('--replace');
  const filenameArg = args.find((a) => !a.startsWith('--'));

  let targetFile = filenameArg;
  if (!targetFile) {
    const backups = BackupService.listBackups();
    if (backups.length === 0) {
      console.error('No backup files found in database/backups/. Run backup first.');
      process.exit(1);
    }
    targetFile = backups[0].filename;
    console.log(`No filename passed; using latest backup: ${targetFile}`);
  }

  try {
    const summary = await BackupService.restoreBackup(targetFile, { replace });
    console.log('================ DATABASE RESTORE SUCCESSFUL ================');
    console.log(`Source File     : ${summary.filename}`);
    console.log(`Mode            : ${summary.mode}`);
    console.log(`Tables Checked  : ${summary.tablesProcessed}`);
    console.log(`Rows Inserted   : ${summary.restoredRows}`);
    console.log('=============================================================');
  } catch (err) {
    console.error('Restore failed:', err.message || err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

main();
