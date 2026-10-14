# Database Design Specification

## 1. Relational Database Overview
The **UniSmart AI** database is built on **PostgreSQL 15+**. It implements a normalized relational schema adhering to Third Normal Form (3NF), guaranteeing ACID transaction guarantees, referential integrity, and zero data redundancy.

---

## 2. Core Entity Domains (28 Relational Tables)

The database schema is organized into 8 interconnected functional domains:

### Domain 1: Identity, Roles & Permissions
1. `users`: Core account identity (email, password hash, status, timestamps).
2. `roles`: Role definitions (`student`, `teacher`, `department_admin`, `super_admin`).
3. `permissions`: Atomic permissions (`attendance:create`, `grades:edit`, `timetable:manage`).
4. `role_permissions`: Join table linking roles to permissions.
5. `user_roles`: Multi-role assignment linking users to roles.

### Domain 2: Academic Organization
6. `faculties`: University faculties (e.g., Faculty of Computer Science & IT).
7. `departments`: Academic departments (e.g., Department of Software Engineering).
8. `programs`: Degree programs (e.g., BS Computer Science, MS Software Engineering).
9. `academic_sessions`: Semester sessions (e.g., Fall 2026, Spring 2027) with active semester flags.
10. `courses`: Course catalogue (code, title, credit hours, prerequisites).
11. `sections`: Active course offerings (e.g., CS-101 Section A) assigned to a session and teacher.
12. `rooms`: Physical campus venues with capacity and room type tags (Lecture Hall, Computer Lab).

### Domain 3: People Profiles & Enrollments
13. `students`: Student profile data (roll number, registration number, program FK, CGPA, admission date).
14. `teachers`: Faculty profile data (employee ID, department FK, designation, specialization).
15. `enrollments`: Student course section registrations with semester status (Enrolled, Dropped, Completed).

### Domain 4: Attendance Management
16. `attendance_sessions`: Lecture instances marked by a teacher (date, slot, topic, section FK).
17. `attendance_records`: Individual student status per session (Present, Absent, Late, Excused) with a composite unique constraint preventing duplicate entries.

### Domain 5: Assessments, Exams & Results
18. `assignments`: Course homework and projects (title, instructions, due date, max marks).
19. `submissions`: Student uploaded submissions (file path, timestamp, grade, feedback).
20. `questions`: Question bank items (text, options, correct answer, Bloom's level, draft status).
21. `exams`: Formal exams (Midterm, Final, Quiz) linked to sections with weightage.
22. `results`: Student exam marks, letter grade, and computed GPA.

### Domain 6: Timetable & Scheduling
23. `timetable_slots`: Weekly scheduled lectures (day of week, start time, end time, section FK, room FK).

### Domain 7: Communications & Grievances
24. `complaints`: Student grievance tickets with category, severity, and resolution state.
25. `complaint_status_history`: Audit trail of complaint lifecycle transitions.
26. `announcements`: Broadcast messages targeted at university, department, or section level.
27. `notifications`: In-app user notifications with read/unread flags.

### Domain 8: AI & Security Audit
28. `ai_conversations`: Chat sessions with the Copilot.
29. `ai_messages`: User queries and AI responses with context attribution links.
30. `audit_logs`: Append-only security log recording sensitive actions (actor, action, old/new values, IP).

---

## 3. Database Design Rules
1. **Primary Keys**: Every table uses a `BIGSERIAL` or `UUID` primary key named `id`.
2. **Timestamps**: All tables include `created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP` and `updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP`.
3. **Foreign Keys**: Enforce `ON DELETE RESTRICT` for financial and academic records to prevent accidental cascade destruction; use `ON DELETE CASCADE` only for child collections (e.g. `attendance_records` belonging to an `attendance_session`).
4. **Soft Deletes**: Critical master records (users, courses, students) utilize `deleted_at TIMESTAMPTZ NULL` to preserve historical integrity.
