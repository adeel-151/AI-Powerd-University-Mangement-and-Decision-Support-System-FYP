# Database Backup & Disaster Recovery Guide

This document defines standard operational procedures for taking logical backups, point-in-time snapshots, and restoring the PostgreSQL database for **UniSmart AI**.

---

## 1. Backup Strategies

### 1.1 Logical Dump (`pg_dump`)
Logical backups export SQL commands and table definitions, offering cross-version portability:

```bash
# 1. Custom Compressed Format (Recommended for fast selective restoration)
pg_dump -U postgres -h localhost -p 5433 -F c -b -v -f "database/backups/unismart_backup_$(date +%Y%m%d_%H%M%S).dump" unismart_ai

# 2. Plain-text SQL Format (Human-readable schema and data)
pg_dump -U postgres -h localhost -p 5433 -F p -v -f "database/backups/unismart_plain_$(date +%Y%m%d).sql" unismart_ai

# 3. Schema-Only Dump (Zero data, only structure for development)
pg_dump -U postgres -h localhost -p 5433 --schema-only -f "database/backups/unismart_schema_only.sql" unismart_ai
```

### 1.2 Automated Daily Backup Script (PowerShell)
A recurring backup task runs daily via Windows Task Scheduler or cron:
```powershell
# scripts/backup-db.ps1
$DateStr = Get-Date -Format "yyyyMMdd_HHmmss"
$BackupDir = "database/backups"
$BackupFile = "$BackupDir/unismart_auto_$DateStr.dump"

if (-not (Test-Path $BackupDir)) { New-Item -ItemType Directory -Path $BackupDir -Force }

& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U postgres -h localhost -p 5433 -F c -f $BackupFile unismart_ai
Write-Output "Database successfully backed up to $BackupFile"
```

---

## 2. Restoration Procedures

### 2.1 Restoring from a Custom Dump (`pg_restore`)
```bash
# 1. Drop existing database if rebuilding from scratch (CAUTION: Destructive)
dropdb -U postgres -h localhost -p 5433 unismart_ai
createdb -U postgres -h localhost -p 5433 unismart_ai

# 2. Execute pg_restore with parallelism and verbose output
pg_restore -U postgres -h localhost -p 5433 -d unismart_ai -v "database/backups/unismart_backup_20261013.dump"
```

### 2.2 Restoring from Plain-Text SQL
```bash
psql -U postgres -h localhost -p 5433 -d unismart_ai -f "database/backups/unismart_plain_20261013.sql"
```

---

## 3. Disaster Recovery Protocol
1. **Verification of Dump Integrity**: Every backup file is tested on a staging environment weekly to verify restore integrity.
2. **Exclusion from Version Control**: Backup files (`.dump`, `.sql.bak`) are strictly added to `.gitignore` to prevent committing sensitive student transcripts to Git repositories.
