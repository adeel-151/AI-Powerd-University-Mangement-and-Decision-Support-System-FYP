# Database Migration Guide

This document describes the database migration workflow, file conventions, execution order, and rollback policies for **UniSmart AI**.

---

## 1. Migration Philosophy & Rules
1. **Source of Truth**: Version-controlled SQL scripts inside `database/migrations/` and `database/schema/` are the authoritative definition of the database structure.
2. **Deterministic Versioning**: Migrations are prefixed with a four-digit sequential integer (`0001_create_users.sql`, `0002_create_roles_permissions.sql`).
3. **Idempotence & Safety**: Every migration script must be safe to execute inside an explicit database transaction block (`BEGIN; ... COMMIT;`). If an error occurs, the entire migration rolls back cleanly.
4. **Zero Production Mutation**: Direct manual schema alteration via pgAdmin in production environments is strictly prohibited; all changes must pass through a versioned migration script.

---

## 2. Standard Schema Execution Order

For fresh installations, the schema files located in `database/schema/` must be applied in the following sequence:

```bash
# 1. Extensions (UUID, pg_trgm, pgcrypto)
psql -d unismart_ai -f database/schema/00_extensions.sql

# 2. Identity, Roles & Permissions
psql -d unismart_ai -f database/schema/01_users_roles_permissions.sql

# 3. Faculties & Departments
psql -d unismart_ai -f database/schema/02_faculties_departments.sql

# 4. Programs & Academic Sessions
psql -d unismart_ai -f database/schema/03_programs_academic_sessions.sql

# 5. Students & Teachers
psql -d unismart_ai -f database/schema/04_students_teachers.sql

# 6. Courses, Sections & Rooms
psql -d unismart_ai -f database/schema/05_courses_sections_rooms.sql

# 7. Student Enrollments
psql -d unismart_ai -f database/schema/06_enrollments.sql

# 8. Attendance Sessions & Records
psql -d unismart_ai -f database/schema/07_attendance.sql

# 9. Assignments & Submissions
psql -d unismart_ai -f database/schema/08_assignments_submissions.sql

# 10. Question Bank, Exams & Results
psql -d unismart_ai -f database/schema/09_questions_exams_results.sql

# 11. Timetable Slots
psql -d unismart_ai -f database/schema/10_timetable.sql

# 12. Complaints & Status History
psql -d unismart_ai -f database/schema/11_complaints_status_history.sql

# 13. Announcements & Notifications
psql -d unismart_ai -f database/schema/12_announcements_notifications.sql

# 14. AI Conversations & Messages
psql -d unismart_ai -f database/schema/13_ai_conversations_messages.sql

# 15. Audit Logs
psql -d unismart_ai -f database/schema/14_audit_logs.sql

# 16. Performance Indexes & Constraints
psql -d unismart_ai -f database/schema/15_indexes_constraints.sql
```

---

## 3. Seed Data Application
After schema installation, populate initial baseline roles and synthetic test records using `database/seeds/`:
```bash
psql -d unismart_ai -f database/seeds/001_roles_permissions.sql
psql -d unismart_ai -f database/seeds/002_demo_faculties_departments.sql
psql -d unismart_ai -f database/seeds/003_demo_courses_sections.sql
psql -d unismart_ai -f database/seeds/004_demo_users.sql
psql -d unismart_ai -f database/seeds/005_demo_academic_data.sql
```
