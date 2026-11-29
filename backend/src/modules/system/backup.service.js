const fs = require('fs');
const path = require('path');
const { pool } = require('../../database/pool');
const { withTransaction } = require('../../database/transaction');
const { NotFoundError, BadRequestError } = require('../../errors/app-error');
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

    logger.info('Initiating full administrative database snapshot...');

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
        const allRowsRes = await pool.query(`SELECT * FROM "${table}"`);
        const rows = allRowsRes.rows;
        totalRecordsCount += rows.length;

        tablesData[table] = {
          totalRows: rows.length,
          snapshotRows: rows,
        };
      } catch (err) {
        logger.warn(`Could not dump table ${table}: ${err.message}`);
      }
    }

    const backupPayload = {
      system: 'UniSmart AI University Management System',
      format: 'unismart-full-json-v2',
      version: '2.0.0',
      createdAt: new Date().toISOString(),
      database: 'unismart_ai',
      tablesCount: tableNames.length,
      totalRecordsCount,
      tables: tablesData,
    };

    fs.writeFileSync(filePath, JSON.stringify(backupPayload), 'utf8');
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

  static async _getTopologicalTableOrder(client, targetTables) {
    const fkRes = await client.query(`
      SELECT DISTINCT
        tc.table_name AS child_table,
        ccu.table_name AS parent_table
      FROM information_schema.table_constraints tc
      JOIN information_schema.constraint_column_usage ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.constraint_schema = tc.constraint_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name <> ccu.table_name
    `);

    const targetSet = new Set(targetTables);
    const parentsOf = new Map();
    for (const t of targetTables) {
      parentsOf.set(t, new Set());
    }
    for (const row of fkRes.rows) {
      if (targetSet.has(row.child_table) && targetSet.has(row.parent_table)) {
        parentsOf.get(row.child_table).add(row.parent_table);
      }
    }

    const ordered = [];
    const visited = new Set();
    const visiting = new Set();

    const visit = (table) => {
      if (visited.has(table) || visiting.has(table)) return;
      visiting.add(table);
      for (const parent of parentsOf.get(table) || []) {
        visit(parent);
      }
      visiting.delete(table);
      visited.add(table);
      ordered.push(table);
    };

    for (const t of targetTables) {
      visit(t);
    }

    return ordered;
  }

  static async restoreBackup(filename, { replace = false } = {}) {
    if (!filename || typeof filename !== 'string') {
      throw new BadRequestError('Backup filename is required.');
    }

    const safeFilename = path.basename(filename);
    const filePath = path.join(this.getBackupDir(), safeFilename);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundError(`Backup file '${safeFilename}' not found.`);
    }

    let payload;
    try {
      payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (_err) {
      throw new BadRequestError('Backup file is not valid JSON.');
    }

    if (!payload || !payload.tables || typeof payload.tables !== 'object') {
      throw new BadRequestError('Backup payload is missing table data.');
    }

    const summary = await withTransaction(async (client) => {
      const colsRes = await client.query(`
        SELECT table_name, column_name, data_type
        FROM information_schema.columns
        WHERE table_schema = 'public'
      `);

      const schemaMap = new Map();
      for (const row of colsRes.rows) {
        if (!schemaMap.has(row.table_name)) {
          schemaMap.set(row.table_name, new Map());
        }
        schemaMap.get(row.table_name).set(row.column_name, row.data_type);
      }

      const candidateTables = Object.keys(payload.tables).filter((t) => schemaMap.has(t));
      const orderedTables = await this._getTopologicalTableOrder(client, candidateTables);

      if (replace && orderedTables.length > 0) {
        const quotedTables = orderedTables.map((t) => `"${t}"`).join(', ');
        await client.query(`TRUNCATE TABLE ${quotedTables} RESTART IDENTITY CASCADE`);
      }

      let restoredRows = 0;
      let restoredTables = 0;

      for (const table of orderedTables) {
        const tableDump = payload.tables[table];
        const rows = Array.isArray(tableDump?.snapshotRows) ? tableDump.snapshotRows : [];
        if (rows.length === 0) continue;

        const colTypes = schemaMap.get(table);
        let rowsToInsert = rows;

        // In merge mode, skip rows whose primary key 'id' already exists before triggers fire
        if (!replace && colTypes.has('id')) {
          const existingRes = await client.query(`SELECT id FROM "${table}"`);
          const existingIds = new Set(existingRes.rows.map((r) => String(r.id)));
          rowsToInsert = rows.filter((r) => r.id === undefined || !existingIds.has(String(r.id)));
          if (rowsToInsert.length === 0) continue;
        }

        const sampleCols = Object.keys(rowsToInsert[0]).filter((col) => colTypes.has(col));
        if (sampleCols.length === 0) continue;

        await client.query('SAVEPOINT sp_trig');
        let triggersDisabled = false;
        try {
          await client.query(`ALTER TABLE "${table}" DISABLE TRIGGER USER`);
          triggersDisabled = true;
        } catch {
          await client.query('ROLLBACK TO SAVEPOINT sp_trig');
        }
        await client.query('RELEASE SAVEPOINT sp_trig');

        let tableInserted = 0;
        const batchSize = Math.max(1, Math.min(250, Math.floor(60000 / sampleCols.length)));
        const quotedCols = sampleCols.map((c) => `"${c}"`).join(', ');

        for (let offset = 0; offset < rowsToInsert.length; offset += batchSize) {
          const batch = rowsToInsert.slice(offset, offset + batchSize);
          const valueGroups = [];
          const params = [];
          let pIdx = 1;

          for (const record of batch) {
            const group = [];
            for (const col of sampleCols) {
              group.push(`$${pIdx++}`);
              const val = record[col];
              const type = colTypes.get(col);
              if (val !== undefined && val !== null && (type === 'jsonb' || type === 'json')) {
                params.push(typeof val === 'string' ? val : JSON.stringify(val));
              } else {
                params.push(val === undefined ? null : val);
              }
            }
            valueGroups.push(`(${group.join(', ')})`);
          }

          const insertSql = `INSERT INTO "${table}" (${quotedCols}) VALUES ${valueGroups.join(', ')} ON CONFLICT DO NOTHING`;
          const res = await client.query(insertSql, params);
          tableInserted += res.rowCount || 0;
        }

        if (triggersDisabled) {
          await client.query(`ALTER TABLE "${table}" ENABLE TRIGGER USER`);
        }

        if (colTypes.has('id')) {
          try {
            await client.query(
              `SELECT setval(pg_get_serial_sequence($1, 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1))`,
              [table]
            );
          } catch (_seqErr) {
            // Non-serial primary key (e.g. UUID) — skip sequence sync safely
          }
        }

        if (tableInserted > 0) {
          restoredTables += 1;
          restoredRows += tableInserted;
        }
      }

      return {
        filename: safeFilename,
        mode: replace ? 'replace' : 'merge',
        tablesProcessed: orderedTables.length,
        restoredTables,
        restoredRows,
        restoredAt: new Date().toISOString(),
      };
    });

    logger.info(`Database restore completed from ${safeFilename}: ${summary.restoredRows} row(s) across ${summary.restoredTables} table(s).`);
    return summary;
  }
}

module.exports = BackupService;
