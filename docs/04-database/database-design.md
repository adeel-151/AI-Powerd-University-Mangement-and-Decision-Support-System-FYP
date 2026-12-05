# Database Design Specification

## 1. Relational Database Overview & Rationale
The **UniSmart AI** database is engineered on **PostgreSQL 15+ / 16+**. PostgreSQL is selected as the authoritative relational database for structured academic and administrative records, strictly enforcing foreign keys, constraints, ACID transactions, and referential integrity.

Unlike document stores or unstructured databases, an enterprise university management system requires strict relational guarantees:
- **Zero Orphaned Records**: Enforced through cascading rules (`CASCADE`, `RESTRICT`, `SET NULL`).
- **Data Integrity & Consistency**: Enforced via multi-column unique constraints and check constraints (e.g., student attendance records, room booking overlaps).
- **Auditability & Compliance**: Immutable audit trails and temporal triggers ensuring that all grades, roll calls, and role changes are traceable to specific actors.
- **Relational Normalization**: Standardized in **Third Normal Form (3NF)** and verified against Boyce-Codd Normal Form (BCNF), eliminating update, insertion, and deletion anomalies.

---

## 2. Core Entities Catalog

The implemented PostgreSQL schema spans sequential DDL scripts `00_extensions.sql` through `22_background_jobs.sql` (**49 live base tables** in the seeded `unismart_ai` instance) organized into cohesive functional domains:

| Domain | Core & Extended Entities | Primary Rationale |
|---|---|---|
| **Identity, Sessions & RBAC** | `users`, `roles`, `permissions`, `user_roles`, `role_permissions`, `user_sessions`, `password_reset_tokens`, `two_factor_challenges` | JWT auth, 35+ granular permissions, tracked device sessions, 2FA OTP challenges, and time-limited password resets. |
| **Academic Hierarchy** | `faculties`, `departments`, `programs`, `academic_sessions` | Multi-tier university organizational breakdown and active term tracking. |
| **Institutional Profiles** | `students`, `teachers` | Specialization profiles linked to core user accounts. |
| **Physical Facilities** | `rooms` | Inventory of campus lecture halls, computer laboratories, and classrooms with capacities. |
| **Course Catalog** | `courses`, `course_prerequisites`, `sections` | Semester-scoped offerings, prerequisite DAG, and instructor allocations. |
| **Enrollment & Attendance** | `enrollments`, `attendance_sessions`, `attendance_records` | Student registrations, lecture roll calls, and cumulative attendance calculations. |
| **Assessments, Exams & Proctoring** | `assignments`, `submissions`, `questions`, `exams`, `results`, exam proctoring telemetry logs | Coursework submissions, Bloom's taxonomy question bank (`draft`/`approved`), datesheets, grades, and live proctoring telemetry. |
| **Fees & Payments** | `fee_invoices`, `fee_payments` (plus ledger tables from `16_fees_payments.sql`) | Tuition challans, billing summaries, and payment tracking. |
| **Timetabling** | `timetable_slots` | Weekly lecture allocations with room/teacher clash detection and `approval_status` (`draft`/`approved`) publish gating. |
| **Service Desk & Grievance** | `complaints`, `complaint_status_history` | Student grievances with `location`, `evidence_url`, AI routing, manual staff override, and post-resolution `feedback_rating`. |
| **Communication** | `announcements`, `notifications` | Targeted institutional broadcasts and WebSocket-backed alerts. |
| **AI Copilot, Usage & Governance** | `ai_conversations`, `ai_messages`, `ai_risk_assessments`, `ai_usage_logs` | Conversation memory, RAG source citations, 👍/👎 message feedback, token/latency/fallback observability, and early-warning risk scoring. |
| **Governance, Config & Jobs** | `audit_logs`, `system_settings`, `background_jobs` | Immutable audit trail, DB-persisted institutional thresholds & feature flags, and durable asynchronous job queue state. |

---

## 3. Relational Architecture & Cardinalities

```
Users 1 ──────── 0..1 Students (user_id UK)
Users 1 ──────── 0..1 Teachers (user_id UK)
Users M ──────── N Roles via user_roles
Roles M ──────── N Permissions via role_permissions

Faculty 1 ────── N Departments
Department 1 ─── N Programs
Department 1 ─── N Courses
Department 1 ─── N Teachers
Program 1 ────── N Students

Course 1 ─────── N Sections
Academic Session 1 ── N Sections
Teacher 1 ────── N Sections (Assigned Instructor)
Course M ─────── N Courses via course_prerequisites

Section M ────── N Students via Enrollments (student_id, section_id UK)
Section 1 ────── N Attendance Sessions
Attendance Session 1 ── N Attendance Records (session_id, student_id UK)

Section 1 ────── N Assignments
Assignment 1 ─── N Submissions (assignment_id, student_id UK)

Course 1 ─────── N Questions (Question Bank)
Section 1 ────── N Exams
Exam 1 ───────── N Results (exam_id, student_id UK)

Section 1 ────── N Timetable Slots
Room 1 ───────── N Timetable Slots (room_id, day, start_time UK)

Student 1 ────── N Complaints
Complaint 1 ──── N Complaint Status History
User 1 ───────── N Announcements / Notifications / Audit Logs
User 1 ───────── N AI Conversations 1 ── N AI Messages
Student 1 ────── N AI Risk Assessments
```

---

## 4. Normalization Formal Verification

1. **First Normal Form (1NF)**:
   - All relations possess a primary key.
   - All column values are atomic. No multi-valued attributes or nested arrays are used for relational references.
   - Repeating groups (such as multiple roles per user or multiple prerequisites per course) are extracted into independent bridge tables (`user_roles`, `course_prerequisites`).

2. **Second Normal Form (2NF)**:
   - All tables satisfy 1NF.
   - All non-prime attributes are fully functionally dependent on the entire candidate key. No partial key dependencies exist on any composite key table.

3. **Third Normal Form (3NF)**:
   - All tables satisfy 2NF.
   - No transitive functional dependencies exist ($X \to Y$ and $Y \to Z$ where $Z$ is non-prime).
   - For example: A student does not store the faculty name or department name directly. It only references `program_id`. The department is retrieved through `programs.department_id`, and faculty through `departments.faculty_id`.

4. **Boyce-Codd Normal Form (BCNF)**:
   - For every functional dependency $X \to Y$, $X$ is a superkey. All functional determinants in the schema are candidate keys.

---

## 5. Automated Data Lifecycle & Procedural Rules

The PostgreSQL schema enforces key business invariants at the database engine level:

1. **Temporal Triggers**: All mutable tables feature a `BEFORE UPDATE` trigger invoking `update_timestamp()` to keep `updated_at` timestamps accurate without relying on application layer code.
2. **Duplicate Term Enrollment Prevention**: Trigger `trg_check_duplicate_course_session_enrollment` ensures a student cannot register for multiple sections of the same course in a single semester.
3. **Roll Call Enrollment Verification**: Trigger `trg_check_attendance_student_enrollment` guarantees that roll calls only record statuses for students who are actively enrolled in that section.
4. **Collision Engine**: Trigger `trg_check_timetable_collisions` evaluates time-interval intersections to guarantee that neither rooms nor instructors can be double-booked for concurrent lectures.
5. **Score Boundary Enforcement**: Triggers `trg_validate_submission_marks` and `trg_validate_exam_marks_limit` verify that scores cannot exceed the maximum configured points for the respective task.
6. **Automatic Grievance Transition Auditing**: Trigger `trg_log_complaint_status` automatically captures state transitions into `complaint_status_history`.

---

## 6. Indexing & Query Optimization Strategy

Indexes are implemented strictly based on relational join conditions and measured query filter paths:
- **Foreign Key Indexes**: Every foreign key is explicitly indexed with B-Tree indexes to prevent costly sequential scans during table joins.
- **Partial Indexes**: Used for performance gains on low-cardinality boolean filters:
  - `idx_users_is_active` on `users(is_active) WHERE is_active = TRUE`
  - `idx_notifications_user_unread` on `notifications(user_id) WHERE is_read = FALSE`
  - `idx_academic_sessions_active` on `academic_sessions(is_active) WHERE is_active = TRUE`
  - `idx_ai_risk_flagged` on `ai_risk_assessments(risk_band) WHERE is_flagged = TRUE`
- **Composite Indexes**: Used for frequent multi-column range and aggregation queries:
  - `(section_id, session_date DESC)` on `attendance_sessions`
  - `(student_id, status)` on `attendance_records` for cumulative percentage calculations
  - `(room_id, day_of_week, start_time, end_time)` on `timetable_slots`
  - `(target_audience, target_id, is_published)` on `announcements`
  - `(actor_id, created_at DESC)` on `audit_logs`
