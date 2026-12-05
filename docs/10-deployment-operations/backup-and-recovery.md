# Backup and Recovery

UniSmart AI supports both an integrated streaming application snapshot engine (`BackupService`) and standard PostgreSQL DBA tooling (`pg_dump` / `pg_restore`).

---

## 1. Integrated Streaming Snapshot Engine (`BackupService`)

Accessible to `super_admin` users via `/admin/system` (`SystemPage`) and the System API (`/api/v1/system`):

| Operation | Endpoint | Behavior |
| :--- | :--- | :--- |
| List Snapshots | `GET /api/v1/system/backup` | Lists stored `.json.gz` snapshots inside `database/backups/` with sizes and timestamps. |
| Create Snapshot | `POST /api/v1/system/backup` | Streams all PostgreSQL tables into a gzip-compressed `.json.gz` archive; supports asynchronous execution via `background_jobs` (`JobQueueService`). |
| Download Snapshot | `GET /api/v1/system/backup/:filename/download` | Streams a `.json.gz` archive securely to the administrator's browser. |
| Restore Snapshot | `POST /api/v1/system/backup/:filename/restore` | Executes transactional, foreign-key-ordered restoration supporting `merge` and `replace` modes. |

> [!CAUTION]
> Always take a fresh snapshot before running `replace` restores in staging or production environments, and verify background job completion notifications (`job_completed`) before reopening writes.

---

## 2. Native PostgreSQL CLI Procedures

### Creating a Physical / Logical PostgreSQL Dump

```powershell
# Compressed custom-format dump suitable for selective or full pg_restore
pg_dump -Fc --no-owner --no-acl -d unismart_ai -f unismart_ai_backup.dump
```

### Restoring from `pg_dump`

```powershell
# Restore into a freshly created PostgreSQL database
createdb unismart_ai_restored
pg_restore --no-owner --no-acl -d unismart_ai_restored unismart_ai_backup.dump
```

---

## 3. Recovery Verification Checklist

1. Confirm row counts across core tables (`users`, `students`, `faculty`, `courses`, `sections`, `enrollments`, `assessments`, `audit_logs`).
2. Verify `/health` and `/api/v1/health` return database-healthy status.
3. Verify login flows (`/api/v1/auth/login`) and recent audit entries appear intact in `/admin/audit-logs`.
