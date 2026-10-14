# Operational Backup & Recovery Protocol

## 1. Automated Snapshot Schedules

| Asset | Mechanism | Frequency | Retention Window | Destination |
|---|---|---|---|---|
| **PostgreSQL Database** | Logical dump via `pg_dump` | Daily at 02:00 AM | 30 Days | Encrypted Local & Offsite NAS |
| **Vector Database** | Directory backup of ChromaDB | Weekly | 4 Weeks | Secondary Storage |
| **Uploaded Documents** | Filesystem archive of `uploads/` | Daily incremental | 30 Days | Secure Backup Volume |

---

## 2. Recovery Time & Point Objectives
- **Recovery Point Objective (RPO)**: < 24 Hours (Maximum potential data loss window).
- **Recovery Time Objective (RTO)**: < 30 Minutes (Time required to restore a fresh database container and replay migrations).

---

## 3. Disaster Recovery Drill
A simulated restoration test must be executed before each semester:
1. Spin up a blank PostgreSQL staging container.
2. Replay latest logical dump: `pg_restore -d unismart_staging backup.dump`.
3. Run automated smoke tests (`npm run test:api`) against the restored database.
