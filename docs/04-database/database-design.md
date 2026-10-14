# Database Design Specification

## 1. Relational Database Overview & Rationale
The **UniSmart AI** database is built on **PostgreSQL 15+**. PostgreSQL is selected as the authoritative relational database for structured academic and administrative records, strictly enforcing foreign keys, constraints, ACID transactions, and referential integrity.

---

## 2. Core Entities (Master Chapter 9.1)

| Entity | Purpose | Key Relationships |
|---|---|---|
| `users` | Authentication and common identity | roles, profiles, audit logs |
| `students` | Student-specific academic profile | users, programs, enrollments |
| `teachers` | Teacher-specific profile | users, departments, course assignments |
| `faculties` | Top-level organizational unit | departments |
| `departments` | Academic/administrative unit | faculties, users, programs, courses |
| `programs` | Degree/program structure | departments, students, semesters |
| `courses` | Course catalog | departments, sections, prerequisites |
| `sections` | Course offering for a term | courses, teachers, students, timetable |
| `enrollments` | Student-section membership | students, sections |
| `attendance_sessions` | Scheduled class attendance event | sections, rooms, teacher |
| `attendance_records` | Per-student attendance | attendance_sessions, students |
| `assignments` | Course assignments | sections, users |
| `submissions` | Student work | assignments, students |
| `questions` | Question bank | courses/sections, creator |
| `exams` | Exam schedule | sections, rooms |
| `results` | Marks/results | students, courses/exams |
| `timetable_slots` | Schedule entries | sections, rooms, teachers |
| `complaints` | Service request/complaint | users, departments, status history |
| `notifications` | User notifications | users, entities |
| `ai_conversations` | AI session metadata | users |
| `ai_messages` | User/assistant messages metadata | ai_conversations |
| `audit_logs` | Security and action trail | users + target entity |

---

## 3. Example Relational Relationships (Master Chapter 9.2)

```
Users 1 ──────── 1 Students / Teachers
Faculty 1 ────── N Departments
Department 1 ─── N Programs
Department 1 ─── N Courses
Course 1 ─────── N Sections
Section N ────── N Students via Enrollments
Section 1 ────── N Attendance Sessions
Attendance Session 1 ─── N Attendance Records
Section 1 ────── N Assignments / Exams / Timetable Slots
User 1 ───────── N Complaints / Notifications / Audit Logs
AI Conversation 1 ────── N AI Messages
```

---

## 4. Data Integrity Rules (Master Chapter 9.3)
- **Unique Constraints**: Unique constraints for institutional identifiers (registration number, employee code, course code) and email addresses.
- **Foreign Keys**: Foreign keys enforced on all relational boundaries to eliminate orphan records.
- **Check Constraints**: Enforced check constraints for valid score ranges (0 to 100) and attendance status values.
- **Composite Uniqueness**: Composite unique constraint `(attendance_session_id, student_id)` guaranteeing exactly one attendance record per student per session.
- **Retention & Archival**: Soft deletion utilized only where audit or academic history requires retention; otherwise explicit archival states are used.
- **Timestamps**: `created_at` and `updated_at` timestamps on all mutable business entities.

---

## 5. Indexing Strategy (Master Chapter 9.4)
Index common lookups:
- `users(email)`
- `users(role)`
- `students(registration_number)`
- `teachers(employee_id)`
- `courses(code)`
- `sections(term, session_id)`
- `attendance_sessions(date)`
- `complaints(status)`
- `notifications(recipient_id)`
- `audit_logs(event_timestamp)`

*Indexes are strictly driven by measured query patterns rather than added indiscriminately.*
