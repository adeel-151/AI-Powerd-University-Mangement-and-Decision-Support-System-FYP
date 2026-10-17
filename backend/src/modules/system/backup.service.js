const fs = require('fs');
const path = require('path');
const { pool } = require('../../database/pool');
const logger = require('../../config/logger');

class BackupService {
  static getBackupDir() {
    const backupDir = path.resolve(__dirname, '../../../../database/backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }
    return backupDir;
  }

  static async createBackup() {
    const backupDir = this.getBackupDir();
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `unismart_backup_${timestamp}.json`;
    const filePath = path.join(backupDir, filename);

    logger.info('Initiating administrative database snapshot...');

    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name ASC;
    `;
    const tablesRes = await pool.query(tablesQuery);
    const tableNames = tablesRes.rows.map((r) => r.table_name);

    let totalRecordsCount = 0;
    const tablesData = {};

    for (const table of tableNames) {
      try {
        const countRes = await pool.query(`SELECT count(*)::int FROM "${table}"`);
        const rowCount = countRes.rows[0].count;
        totalRecordsCount += rowCount;

        const sampleRes = await pool.query(`SELECT * FROM "${table}" LIMIT 200`);
        tablesData[table] = {
          totalRows: rowCount,
          snapshotRows: sampleRes.rows,
        };
      } catch (err) {
        logger.warn(`Could not dump table ${table}: ${err.message}`);
      }
    }

    const backupPayload = {
      system: 'UniSmart AI University Management System',
      version: '1.0.0',
      createdAt: new Date().toISOString(),
      database: 'unismart_ai',
      tablesCount: tableNames.length,
      totalRecordsCount,
      tables: tablesData,
    };

    fs.writeFileSync(filePath, JSON.stringify(backupPayload, null, 2), 'utf8');
    const stats = fs.statSync(filePath);

    logger.info(`Database snapshot created: ${filename} (${(stats.size / 1024).toFixed(2)} KB)`);

    return {
      filename,
      fileSizeKb: parseFloat((stats.size / 1024).toFixed(2)),
      tablesCount: tableNames.length,
      totalRecordsCount,
      createdAt: backupPayload.createdAt,
    };
  }

  static listBackups() {
    const backupDir = this.getBackupDir();
    const files = fs.readdirSync(backupDir);
    const jsonBackups = files
      .filter((f) => f.startsWith('unismart_backup_') && f.endsWith('.json'))
      .map((f) => {
        const filePath = path.join(backupDir, f);
        const stats = fs.statSync(filePath);
        return {
          filename: f,
          sizeKb: parseFloat((stats.size / 1024).toFixed(2)),
          createdAt: stats.mtime.toISOString(),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return jsonBackups;
  }
}

module.exports = BackupService;
