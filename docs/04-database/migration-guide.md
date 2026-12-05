# Database Migration Guide

This document describes the database schema ordering, migration execution, and demo seeding workflow for **UniSmart AI**.

---

## 1. Migration Philosophy & Rules
1. **Source of Truth**: Sequential SQL scripts inside `database/schema/` and forward incremental scripts in `database/migrations/` define all relational tables, triggers, constraints, and indexes.
2. **Idempotence & Safety**: DDL scripts use `IF NOT EXISTS` and transactional guards (`BEGIN; ... COMMIT;`) where applicable.

---

## 2. Sequential Schema Execution Order (`database/schema/`)

Apply the schema scripts sequentially for fresh environments:
```bash
psql -d unismart_ai -f database/schema/00_extensions.sql
psql -d unismart_ai -f database/schema/01_users_roles_permissions.sql
psql -d unismart_ai -f database/schema/02_faculties_departments.sql
psql -d unismart_ai -f database/schema/03_programs_academic_sessions.sql
psql -d unismart_ai -f database/schema/04_students_teachers.sql
psql -d unismart_ai -f database/schema/05_courses_sections_rooms.sql
psql -d unismart_ai -f database/schema/06_enrollments.sql
psql -d unismart_ai -f database/schema/07_attendance.sql
psql -d unismart_ai -f database/schema/08_assignments_submissions.sql
psql -d unismart_ai -f database/schema/09_questions_exams_results.sql
psql -d unismart_ai -f database/schema/10_timetable.sql
psql -d unismart_ai -f database/schema/11_complaints_status_history.sql
psql -d unismart_ai -f database/schema/12_announcements_notifications.sql
psql -d unismart_ai -f database/schema/13_ai_conversations_messages.sql
psql -d unismart_ai -f database/schema/14_audit_logs.sql
psql -d unismart_ai -f database/schema/15_indexes_constraints.sql
psql -d unismart_ai -f database/schema/16_fees_payments.sql
psql -d unismart_ai -f database/schema/17_assessments_grading.sql
psql -d unismart_ai -f database/schema/18_anti_cheat_proctoring.sql
psql -d unismart_ai -f database/schema/19_courses_semester_and_type.sql
psql -d unismart_ai -f database/schema/20_sections_semester.sql
psql -d unismart_ai -f database/schema/21_document_gap_remediation.sql
psql -d unismart_ai -f database/schema/22_background_jobs.sql
```

Or run the Node helper scripts in `backend/`:
```bash
npm run db:migrate --workspace=backend
npm run db:seed --workspace=backend
```

---

## 3. Seed Data Fixtures (`database/seeds/`)
Seed fixtures populate baseline RBAC roles & permissions, faculties, departments, degree programs, courses, rooms, 1-click demo accounts (`admin@unismart.edu`, `cs.admin@unismart.edu`, `dr.tariq@unismart.edu`, `adeel.student@unismart.edu`), and sample attendance/transcript/complaint records.
