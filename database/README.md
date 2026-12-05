# UniSmart AI — PostgreSQL Database Guide

## Overview
This directory contains sequential SQL DDL definitions, incremental migrations, seed data fixtures, ERD diagrams, and runtime `.json.gz` backup snapshots for **UniSmart AI** (tested on **PostgreSQL 18** with **49 live tables**).

## Directory Structure
- `schema/`: Sequential SQL DDL scripts (`00_extensions.sql` through `22_background_jobs.sql`, plus consolidated `unismart_master_schema.sql`) defining the relational tables, indexes, triggers, and integrity constraints in Third Normal Form (3NF).
- `migrations/`: Forward-only, incremental schema modifications.
- `seeds/`: Baseline demo data (roles, permissions, faculties, departments, programs, courses, demo accounts, and academic records).
- `diagrams/`: Mermaid Entity-Relationship Diagrams (ERD) and relational mapping specifications.
- `backups/`: Target directory for runtime streaming gzip backups (`unismart_backup_*.json.gz`) and CLI `pg_dump` artifacts (`.gitignore` excludes data snapshots).

## Key Schema Extensions Beyond Core ERP (`16`–`22`)
- `16_fees_payments.sql`: Student fee invoices, challans, and payment reconciliation.
- `17_assessments_grading.sql` & `18_anti_cheat_proctoring.sql`: Weighted assessment policies, grading scales, and online exam proctoring telemetry logs.
- `19_courses_semester_and_type.sql` & `20_sections_semester.sql`: Semester-scoped course & section catalog metadata.
- `21_document_gap_remediation.sql`: `password_reset_tokens`, `user_sessions`, `two_factor_challenges`, persisted `system_settings` & `feature_flags`, complaint evidence/feedback columns, timetable `approval_status`, and `ai_usage_logs`.
- `22_background_jobs.sql`: Durable PostgreSQL-backed `background_jobs` table (`queued`, `running`, `completed`, `failed`) tracking async risk recalculations and streaming database snapshots.

## Execution
Refer to [docs/04-database/migration-guide.md](../docs/04-database/migration-guide.md) for schema installation commands or run `npm run db:migrate --workspace=backend`.
