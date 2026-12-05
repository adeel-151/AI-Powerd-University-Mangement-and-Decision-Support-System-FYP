# Database Backup & Disaster Recovery Guide

This document defines both **Application-Layer Streaming Gzip Snapshots** (`BackupService`) and **Native PostgreSQL CLI (`pg_dump` / `pg_restore`)** procedures for **UniSmart AI**.

---

## 1. Automated & On-Demand Streaming `.json.gz` Snapshots (Implemented Engine)

The Express backend exposes an administrative backup & recovery engine (`backend/src/modules/system/backup.service.js` and `backup.routes.js`) accessible from **System Control & Observability (`/admin/system`)**:

### 1.1 Streaming Compression Architecture
- Instead of buffering the full database in V8 memory (`81 MB+` uncompressed JSON across 49 tables / ~319,000 rows), `BackupService.createBackup(onProgress)` queries one table at a time and streams chunked JSON records directly through Node's `zlib.createGzip()` into `database/backups/unismart_backup_<timestamp>.json.gz.tmp`, atomically renaming on completion (achieving ~95% disk compression, e.g., `~3.48 MB` compressed).
- Supports **Asynchronous Job Queue Execution** via `POST /api/v1/system/backup?async=true` (returns `HTTP 202 Accepted`, enqueues `'database_backup'` in `background_jobs`, and emits WebSocket `job_update` progress events).

### 1.2 Backup & Transactional Restore Endpoints
- `POST /api/v1/system/backup` (`?async=true` optional) — Generate synchronous or queued `.json.gz` snapshot (Super Admin / Dept Admin).
- `GET /api/v1/system/backup` — List `.json.gz` and legacy `.json` snapshots with size and compression metadata.
- `GET /api/v1/system/backup/download/:filename` — Sanitized attachment download (`application/gzip` or `application/json`).
- `POST /api/v1/system/backup/restore` (`{ filename, replace }`, Super Admin only) — Automatically gunzips `.json.gz` (or parses `.json`), computes topological foreign-key table order inside `withTransaction()`, supports safe `merge` mode (skips existing PKs) or full `replace` mode (`TRUNCATE ... RESTART IDENTITY CASCADE`), and re-synchronizes serial sequences.

---

## 2. Logical CLI Backups (`pg_dump` / `pg_restore`)

### 2.1 Logical Dump (`pg_dump`)
```bash
# Custom Compressed Format (Recommended for CLI operations)
pg_dump -U postgres -h localhost -p 5432 -F c -b -v -f "database/backups/unismart_backup_$(date +%Y%m%d_%H%M%S).dump" unismart_ai

# Plain-text SQL Format
pg_dump -U postgres -h localhost -p 5432 -F p -v -f "database/backups/unismart_plain_$(date +%Y%m%d).sql" unismart_ai
```

### 2.2 Restoring from a Custom CLI Dump (`pg_restore`)
```bash
dropdb -U postgres -h localhost -p 5432 unismart_ai
createdb -U postgres -h localhost -p 5432 unismart_ai
pg_restore -U postgres -h localhost -p 5432 -d unismart_ai -v "database/backups/unismart_backup.dump"
```

---

## 3. Disaster Recovery Protocol
1. **Verification of Snapshot Integrity**: Snapshots are smoke-tested via decompress + transactional `merge` restore verification.
2. **Exclusion from Version Control**: All `.dump`, `.sql`, `.json`, and `.json.gz` backup artifacts under `database/backups/` are excluded by `.gitignore` so student transcripts and credentials are never committed to Git.
