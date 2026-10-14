# Database Relationships & Referential Integrity

This document outlines the cardinalities, foreign key dependency chains, and cascading rules across the **UniSmart AI** database.

---

## 1. Cardinality & Association Map

### 1.1 Identity & Access Hierarchy
- `users` (1) <---> (0..1) `students`: One-to-one optional. A user record may represent a student profile.
- `users` (1) <---> (0..1) `teachers`: One-to-one optional. A user record may represent a faculty profile.
- `users` (1) <---> (N) `user_roles` (N) <---> (1) `roles`: Many-to-many. A user can possess multiple roles; a role belongs to multiple users.
- `roles` (1) <---> (N) `role_permissions` (N) <---> (1) `permissions`: Many-to-many role permission assignments.

### 1.2 University Academic Tree
- `faculties` (1) <---> (N) `departments`: One-to-many. Deleting a faculty is RESTRICTED if departments exist.
- `departments` (1) <---> (N) `programs`: One-to-many. Programs (BSCS, MSSE) belong to one department.
- `departments` (1) <---> (N) `courses`: One-to-many. Courses are owned by an academic department.
- `programs` (1) <---> (N) `students`: One-to-many. A student is enrolled in one primary degree program.
- `courses` (1) <---> (N) `sections`: One-to-many. A course is instantiated into sections per semester.
- `academic_sessions` (1) <---> (N) `sections`: One-to-many. Each section belongs to an academic session.
- `teachers` (1) <---> (N) `sections`: One-to-many. A teacher is assigned to instruct zero or more sections.

### 1.3 Operational Academic Domains
- `students` (1) <---> (N) `enrollments` (N) <---> (1) `sections`: Many-to-many bridge. A student is registered in multiple sections; a section contains multiple students.
- `sections` (1) <---> (N) `attendance_sessions` (1) <---> (N) `attendance_records`:
  - A section holds multiple attendance sessions over a semester.
  - Each attendance session contains multiple attendance records (one per enrolled student).
  - Deleting an `attendance_session` cascades (`ON DELETE CASCADE`) to its child `attendance_records`.
- `sections` (1) <---> (N) `timetable_slots` (N) <---> (1) `rooms`:
  - A section has multiple weekly timetable slots.
  - A room hosts multiple timetable slots throughout the week.

---

## 2. Referential Integrity Action Rules

| Parent Table | Child Table | Foreign Key Column | ON DELETE | ON UPDATE | Rationale |
|---|---|---|---|---|---|
| `users` | `students` | `user_id` | CASCADE | CASCADE | Deleting account deletes student profile. |
| `departments` | `courses` | `department_id` | RESTRICT | CASCADE | Cannot drop department while active courses exist. |
| `courses` | `sections` | `course_id` | RESTRICT | CASCADE | Cannot drop course while active sections exist. |
| `sections` | `enrollments` | `section_id` | RESTRICT | CASCADE | Prevents accidental loss of student transcript data. |
| `attendance_sessions`| `attendance_records` | `session_id` | CASCADE | CASCADE | Deleting attendance session removes its child records. |
| `rooms` | `timetable_slots` | `room_id` | RESTRICT | CASCADE | Cannot delete room that has scheduled lectures. |
| `users` | `audit_logs` | `actor_id` | SET NULL | CASCADE | Audit logs must persist even if the actor account is deleted. |
