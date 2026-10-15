# Database Relationships & Referential Integrity Specification

This document provides the formal referential integrity contract, dependency hierarchy, cascading action matrix, and normalization theorems for the **UniSmart AI** database.

---

## 1. Relational Cardinality and Association Catalog

### 1.1 Identity, Access Control & Governance
- **`users` (1) <---> (0..1) `students`**: One-to-one optional. Every student is a user identity; a user might be a teacher or administrator.
  - Foreign Key: `students.user_id` -> `users.id` (`ON DELETE CASCADE`, `UNIQUE`).
- **`users` (1) <---> (0..1) `teachers`**: One-to-one optional.
  - Foreign Key: `teachers.user_id` -> `users.id` (`ON DELETE CASCADE`, `UNIQUE`).
- **`users` (M) <---> (N) `roles` via `user_roles`**: Many-to-many security role mapping.
  - Foreign Keys: `user_roles.user_id` (`ON DELETE CASCADE`), `user_roles.role_id` (`ON DELETE RESTRICT`).
- **`roles` (M) <---> (N) `permissions` via `role_permissions`**: Granular role-based capability mapping.
  - Foreign Keys: `role_permissions.role_id` (`ON DELETE CASCADE`), `role_permissions.permission_id` (`ON DELETE CASCADE`).
- **`users` (1) <---> (N) `audit_logs`**: One-to-many actor audit log tracking.
  - Foreign Key: `audit_logs.actor_id` -> `users.id` (`ON DELETE SET NULL`).

### 1.2 Academic Organizational Hierarchy
- **`faculties` (1) <---> (N) `departments`**: One-to-many organizational hierarchy.
  - Foreign Key: `departments.faculty_id` -> `faculties.id` (`ON DELETE RESTRICT`).
- **`departments` (1) <---> (N) `programs`**: One-to-many degree offerings.
  - Foreign Key: `programs.department_id` -> `departments.id` (`ON DELETE RESTRICT`).
- **`departments` (1) <---> (N) `courses`**: One-to-many course ownership.
  - Foreign Key: `courses.department_id` -> `departments.id` (`ON DELETE RESTRICT`).
- **`departments` (1) <---> (N) `teachers`**: One-to-many faculty employment.
  - Foreign Key: `teachers.department_id` -> `departments.id` (`ON DELETE RESTRICT`).
- **`programs` (1) <---> (N) `students`**: One-to-many primary degree cohort enrollment.
  - Foreign Key: `students.program_id` -> `programs.id` (`ON DELETE RESTRICT`).

### 1.3 Course Catalog, Prerequisites & Offerings
- **`courses` (M) <---> (N) `courses` via `course_prerequisites`**: Self-referential many-to-many directed acyclic graph (DAG).
  - Foreign Keys: `course_prerequisites.course_id` (`ON DELETE CASCADE`), `course_prerequisites.prerequisite_course_id` (`ON DELETE RESTRICT`).
  - Constraint: `CHECK (course_id <> prerequisite_course_id)`.
- **`courses` (1) <---> (N) `sections`**: One-to-many course semester offerings.
  - Foreign Key: `sections.course_id` -> `courses.id` (`ON DELETE RESTRICT`).
- **`academic_sessions` (1) <---> (N) `sections`**: One-to-many semester offerings.
  - Foreign Key: `sections.session_id` -> `academic_sessions.id` (`ON DELETE RESTRICT`).
- **`teachers` (1) <---> (N) `sections`**: One-to-many faculty course assignments.
  - Foreign Key: `sections.teacher_id` -> `teachers.id` (`ON DELETE SET NULL`).

### 1.4 Student Enrollments, Attendance & Timetable
- **`students` (M) <---> (N) `sections` via `enrollments`**: Many-to-many active class enrollment.
  - Foreign Keys: `enrollments.student_id` (`ON DELETE RESTRICT`), `enrollments.section_id` (`ON DELETE RESTRICT`).
  - Composite Unique: `UNIQUE (student_id, section_id)`.
  - Integrity Trigger: Prevents multi-section enrollment in the same course within a term.
- **`sections` (1) <---> (N) `attendance_sessions`**: One-to-many class roll calls.
  - Foreign Key: `attendance_sessions.section_id` -> `sections.id` (`ON DELETE RESTRICT`).
- **`attendance_sessions` (1) <---> (N) `attendance_records`**: One-to-many student attendance logs.
  - Foreign Key: `attendance_records.session_id` -> `attendance_sessions.id` (`ON DELETE CASCADE`).
- **`students` (1) <---> (N) `attendance_records`**: One-to-many attendance records.
  - Foreign Key: `attendance_records.student_id` -> `students.id` (`ON DELETE RESTRICT`).
  - Composite Unique: `UNIQUE (session_id, student_id)`.
  - Integrity Trigger: Restricts roll calls strictly to enrolled students in that section.
- **`sections` (1) <---> (N) `timetable_slots`**: One-to-many weekly scheduled classes.
  - Foreign Key: `timetable_slots.section_id` -> `sections.id` (`ON DELETE CASCADE`).
- **`rooms` (1) <---> (N) `timetable_slots`**: One-to-many physical facility allocation.
  - Foreign Key: `timetable_slots.room_id` -> `rooms.id` (`ON DELETE RESTRICT`).
  - Integrity Trigger: Collision engine prevents room and instructor double-booking.

### 1.5 Coursework, Assessments, Question Bank & Results
- **`sections` (1) <---> (N) `assignments`**: One-to-many coursework tasks.
  - Foreign Key: `assignments.section_id` -> `sections.id` (`ON DELETE CASCADE`).
- **`assignments` (1) <---> (N) `submissions`**: One-to-many student submission uploads.
  - Foreign Key: `submissions.assignment_id` -> `assignments.id` (`ON DELETE CASCADE`).
- **`students` (1) <---> (N) `submissions`**: One-to-many student submissions.
  - Foreign Key: `submissions.student_id` -> `students.id` (`ON DELETE RESTRICT`).
  - Composite Unique: `UNIQUE (assignment_id, student_id)`.
  - Integrity Trigger: Validates `marks_obtained <= assignment.max_marks`.
- **`courses` (1) <---> (N) `questions`**: One-to-many question bank entries.
  - Foreign Key: `questions.course_id` -> `courses.id` (`ON DELETE CASCADE`).
- **`sections` (1) <---> (N) `exams`**: One-to-many scheduled exams.
  - Foreign Key: `exams.section_id` -> `sections.id` (`ON DELETE CASCADE`).
- **`exams` (1) <---> (N) `results`**: One-to-many student marks entries.
  - Foreign Key: `results.exam_id` -> `exams.id` (`ON DELETE CASCADE`).
- **`students` (1) <---> (N) `results`**: One-to-many exam results.
  - Foreign Key: `results.student_id` -> `students.id` (`ON DELETE RESTRICT`).
  - Composite Unique: `UNIQUE (exam_id, student_id)`.
  - Integrity Trigger: Validates `marks_obtained <= exam.total_marks`.

### 1.6 Complaints, Communication & AI Subsystems
- **`students` (1) <---> (N) `complaints`**: One-to-many student grievances.
  - Foreign Key: `complaints.student_id` -> `students.id` (`ON DELETE CASCADE`).
- **`complaints` (1) <---> (N) `complaint_status_history`**: One-to-many status audit logs.
  - Foreign Key: `complaint_status_history.complaint_id` -> `complaints.id` (`ON DELETE CASCADE`).
- **`users` (1) <---> (N) `announcements`**: One-to-many broadcasts.
  - Foreign Key: `announcements.author_id` -> `users.id` (`ON DELETE RESTRICT`).
- **`users` (1) <---> (N) `notifications`**: One-to-many user alerts.
  - Foreign Key: `notifications.user_id` -> `users.id` (`ON DELETE CASCADE`).
- **`users` (1) <---> (N) `ai_conversations`**: One-to-many Copilot chat sessions.
  - Foreign Key: `ai_conversations.user_id` -> `users.id` (`ON DELETE CASCADE`).
- **`ai_conversations` (1) <---> (N) `ai_messages`**: One-to-many chat messages.
  - Foreign Key: `ai_messages.conversation_id` -> `ai_conversations.id` (`ON DELETE CASCADE`).
- **`students` (1) <---> (N) `ai_risk_assessments`**: One-to-many student risk evaluations.
  - Foreign Key: `ai_risk_assessments.student_id` -> `students.id` (`ON DELETE CASCADE`).

---

## 2. Referential Integrity Action Rules (Cascade Matrix)

| Parent Table | Child Table | Foreign Key Column | ON DELETE | ON UPDATE | Rationale & Architectural Rule |
|---|---|---|---|---|---|
| `users` | `students` | `user_id` | **CASCADE** | CASCADE | Student profile is co-dependent on user identity. |
| `users` | `teachers` | `user_id` | **CASCADE** | CASCADE | Teacher profile is co-dependent on user identity. |
| `users` | `user_roles` | `user_id` | **CASCADE** | CASCADE | Revokes permissions automatically upon user removal. |
| `roles` | `user_roles` | `role_id` | **RESTRICT** | CASCADE | Prevents dropping core security roles while assigned to accounts. |
| `faculties` | `departments` | `faculty_id` | **RESTRICT** | CASCADE | Cannot drop faculty while child departments exist. |
| `departments` | `programs` | `department_id` | **RESTRICT** | CASCADE | Prevents orphan degree programs. |
| `departments` | `courses` | `department_id` | **RESTRICT** | CASCADE | Prevents orphan courses. |
| `programs` | `students` | `program_id` | **RESTRICT** | CASCADE | Enrolled students must belong to a legitimate program. |
| `courses` | `sections` | `course_id` | **RESTRICT** | CASCADE | Cannot drop course while historical offerings exist. |
| `sections` | `enrollments` | `section_id` | **RESTRICT** | CASCADE | Safeguards student transcripts and enrollment records. |
| `attendance_sessions`| `attendance_records` | `session_id` | **CASCADE** | CASCADE | Attendance records are child items of the roll call event. |
| `assignments` | `submissions` | `assignment_id`| **CASCADE** | CASCADE | Submissions are child records of the assignment task. |
| `exams` | `results` | `exam_id` | **CASCADE** | CASCADE | Exam score sheets cascade if the exam itself is discarded. |
| `rooms` | `timetable_slots` | `room_id` | **RESTRICT** | CASCADE | Cannot delete room with scheduled lectures. |
| `complaints` | `complaint_status_history`| `complaint_id`| **CASCADE** | CASCADE | History transitions cascade with complaint deletion. |
| `users` | `audit_logs` | `actor_id` | **SET NULL** | CASCADE | Security audit entries are immutable and preserved even if actor account is deleted. |

---

## 3. Normalization Rigor & Proof (1NF to 3NF & BCNF)

### 3.1 First Normal Form (1NF) Compliance
- Every table has a primary key (`id` BIGINT or composite candidate key).
- Every attribute contains only atomic, scalar values (no comma-separated lists or arrays of foreign keys). Multi-role users are decomposed into `user_roles`. Multi-prerequisite courses are decomposed into `course_prerequisites`.
- No repeating groups exist in any relation.

### 3.2 Second Normal Form (2NF) Compliance
- Meets 1NF.
- No partial dependencies exist: every non-key attribute is functionally dependent on the **whole candidate key**.
- In composite key tables (`user_roles`, `role_permissions`, `course_prerequisites`), there are no descriptive attributes that depend on only part of the primary key.

### 3.3 Third Normal Form (3NF) Compliance
- Meets 2NF.
- No transitive dependencies exist ($X \to Y$ and $Y \to Z$ where $Z$ is non-prime).
- Example: Student records store `program_id` and do not duplicate department or faculty details. Department details reside in `departments`, and faculty details reside in `faculties`. Resolving a student's faculty requires explicit SQL joins: `students -> programs -> departments -> faculties`.

### 3.4 Boyce-Codd Normal Form (BCNF) Compliance
- For every non-trivial functional dependency $X \to Y$, $X$ is a superkey.
- All non-key attributes are determined solely by the candidate keys.
