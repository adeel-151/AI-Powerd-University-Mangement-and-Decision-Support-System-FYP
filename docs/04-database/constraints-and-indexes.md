# Database Constraints & Performance Indexes

This document provides the exhaustive catalog of business integrity constraints (Primary Keys, Foreign Keys, Unique Keys, Check Constraints), procedural database triggers, and PostgreSQL performance indexes for **UniSmart AI**.

---

## 1. Business Integrity Constraints

### 1.1 Unique Constraints (Data Deduplication)

| Table | Constraint Name | Columns | Business Rule Enforced |
|---|---|---|---|
| `users` | `uq_users_email` | `(email)` | Prevents duplicate user accounts |
| `roles` | `uq_roles_name` | `(name)` | Ensures unique security role names |
| `permissions` | `uq_permissions_code` | `(code)` | Eliminates duplicate capability codes |
| `faculties` | `uq_faculties_name`, `uq_faculties_code` | `(name)`, `(code)` | Unique faculty names and abbreviations |
| `departments` | `uq_departments_code` | `(code)` | Unique academic department codes |
| `programs` | `uq_programs_code` | `(code)` | Unique degree program codes (e.g. BSCS) |
| `academic_sessions` | `uq_academic_sessions_name`, `uq_academic_sessions_code` | `(name)`, `(code)` | Unique term names and codes |
| `students` | `uq_students_user`, `uq_students_roll`, `uq_students_reg_no` | `(user_id)`, `(roll_number)`, `(registration_no)` | 1:1 user profile link and unique registrar identifiers |
| `teachers` | `uq_teachers_user`, `uq_teachers_employee_id` | `(user_id)`, `(employee_id)` | 1:1 user profile link and unique staff ID |
| `rooms` | `uq_rooms_building_number` | `(building, room_number)` | Prevents duplicate room numbers within the same building |
| `courses` | `uq_courses_code` | `(course_code)` | Unique institutional course code (e.g. CS-201) |
| `sections` | `uq_section_course_session` | `(course_id, session_id, section_name)` | Prevents duplicate section names for a course in a single term |
| `enrollments` | `uq_enrollments_student_section`| `(student_id, section_id)` | Prevents enrolling a student multiple times into the same section |
| `attendance_sessions` | `uq_attendance_session_slot`| `(section_id, session_date, slot_number)` | Prevents scheduling duplicate roll call sessions in the same slot |
| `attendance_records` | `uq_attendance_record` | `(session_id, student_id)` | Guarantees exactly one attendance record per student per lecture |
| `submissions` | `uq_submissions_assignment_student`| `(assignment_id, student_id)` | Ensures only one active submission entry per student per assignment |
| `results` | `uq_results_exam_student` | `(exam_id, student_id)` | Prevents recording multiple exam marks for the same student |
| `timetable_slots` | `uq_timetable_room_time` | `(room_id, day_of_week, start_time)` | Enforces hardware-level room collision prevention on start times |

---

### 1.2 Check Constraints (Domain Validation)

| Table | Constraint Name | Expression | Business Rule Enforced |
|---|---|---|---|
| `users` | `chk_users_email_format` | `email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'` | Guarantees valid RFC email syntax |
| `departments` | `chk_departments_email` | `contact_email IS NULL OR contact_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'` | Valid contact email if provided |
| `programs` | `chk_programs_semesters` | `total_semesters BETWEEN 1 AND 12` | Restricts program durations to realistic semesters |
| `programs` | `chk_programs_credit_hours`| `total_credit_hours > 0` | Credit requirements must be positive |
| `academic_sessions`| `chk_academic_sessions_dates`| `end_date > start_date` | Chronological consistency of academic terms |
| `students` | `chk_students_semester` | `current_semester BETWEEN 1 AND 12` | Current student semester bounds |
| `students` | `chk_students_cgpa` | `cgpa >= 0.00 AND cgpa <= 4.00` | Enforces 4.0 standard CGPA bounds |
| `students` | `chk_students_status` | `status IN ('active', 'suspended', 'graduated', 'withdrawn', 'on_leave')` | Valid student academic status |
| `teachers` | `chk_teachers_status` | `status IN ('active', 'on_leave', 'resigned', 'retired')` | Valid teacher status |
| `rooms` | `chk_rooms_capacity` | `capacity > 0` | Physical seating capacity must be positive |
| `rooms` | `chk_rooms_type` | `room_type IN ('lecture_hall', 'lab', 'seminar_hall', 'auditorium', 'classroom')` | Permitted room classifications |
| `courses` | `chk_courses_credits` | `credit_hours BETWEEN 1 AND 6` | Valid academic course credit hours |
| `courses` | `chk_courses_total_hours` | `lecture_hours + lab_hours > 0` | Course must require non-zero contact hours |
| `course_prerequisites`| `chk_no_self_prerequisite`| `course_id <> prerequisite_course_id` | Prevents reflexive self-prerequisite loops |
| `sections` | `chk_section_capacity` | `max_capacity > 0` | Section enrollment cap must be positive |
| `enrollments` | `chk_enrollments_numeric_score`| `final_numeric_score BETWEEN 0.00 AND 100.00` | Percentage score bounds |
| `enrollments` | `chk_enrollments_grade_points`| `grade_points BETWEEN 0.00 AND 4.00` | GPA points scale bounds |
| `attendance_records`| `chk_attendance_status` | `status IN ('present', 'absent', 'late', 'excused')` | Permitted attendance statuses |
| `assignments` | `chk_assignments_max_marks` | `max_marks > 0.00` | Assessment marks must be positive |
| `submissions` | `chk_submissions_marks_obtained`| `marks_obtained >= 0.00` | Awarded marks cannot be negative |
| `exams` | `chk_exams_times` | `end_time > start_time` | Exam start must precede exam end |
| `exams` | `chk_exams_total_marks` | `total_marks > 0.00` | Exam total points must be positive |
| `exams` | `chk_exams_weightage` | `weightage_percent BETWEEN 0.00 AND 100.00`| Course weightage bounds |
| `results` | `chk_results_marks_positive`| `marks_obtained >= 0.00` | Exam marks awarded cannot be negative |
| `timetable_slots` | `chk_timetable_times` | `end_time > start_time` | Chronological consistency of class hours |
| `timetable_slots` | `chk_timetable_day` | `day_of_week IN ('monday', ..., 'sunday')` | Valid weekday name |
| `complaints` | `chk_complaints_category` | `category IN ('academic', 'facilities', 'administrative', ...)` | Valid grievance categories |
| `complaints` | `chk_complaints_priority` | `priority IN ('low', 'medium', 'high', 'urgent')` | Valid complaint priority tiers |
| `complaints` | `chk_complaints_ai_urgency`| `ai_urgency_score BETWEEN 0.00 AND 1.00` | Probability / confidence metric bounds |
| `ai_risk_assessments`| `chk_risk_attendance_rate`| `attendance_rate BETWEEN 0.00 AND 100.00` | Attendance percentage bounds |

---

## 2. Procedural Integrity Triggers

PostgreSQL triggers enforce business rules that span across multiple relational tables:

1. **`trg_check_duplicate_course_session_enrollment`** (`enrollments`):
   - *Requirement*: FR-ENROLL-02
   - *Logic*: Prevents a student from enrolling in multiple sections of the same course in the same academic session.

2. **`trg_check_attendance_student_enrollment`** (`attendance_records`):
   - *Requirement*: FR-ATTN-01, FR-ATTN-02
   - *Logic*: Rejects attendance roll call entries for any student who is not actively enrolled in the parent course section.

3. **`trg_validate_submission_marks`** (`submissions`):
   - *Requirement*: FR-ASSESS-03
   - *Logic*: Rejects any instructor grade entry where `marks_obtained > assignment.max_marks`.

4. **`trg_validate_exam_marks_limit`** (`results`):
   - *Requirement*: FR-ASSESS-05
   - *Logic*: Rejects any examination score entry where `marks_obtained > exam.total_marks`.

5. **`trg_check_timetable_collisions`** (`timetable_slots`):
   - *Requirement*: FR-TIME-02, FR-TIME-03
   - *Logic*:
     1. Rejects overlapping time allocations in the same physical room (`room_id`).
     2. Rejects overlapping time allocations for the same instructor (`teacher_id`).

6. **`trg_log_complaint_status`** (`complaints`):
   - *Requirement*: FR-COMP-02
   - *Logic*: Automatically generates an immutable audit record in `complaint_status_history` on initial filing and subsequent status transitions.

7. **`update_timestamp()` Trigger Routine**:
   - Attached to all mutable tables (`users`, `students`, `teachers`, `courses`, `sections`, etc.) to automatically refresh `updated_at` timestamps on modification.

---

## 3. Performance Indexes

### 3.1 Foreign Key & Join Indexes
Every foreign key column in UniSmart AI has an associated B-Tree index to prevent table sequential scans during relational `JOIN` operations:
- `idx_user_roles_user_id`, `idx_user_roles_role_id`
- `idx_departments_faculty_id`
- `idx_programs_department_id`
- `idx_students_program_id`
- `idx_teachers_department_id`
- `idx_courses_department_id`
- `idx_sections_course_id`, `idx_sections_session_id`, `idx_sections_teacher_id`
- `idx_enrollments_student_id`, `idx_enrollments_section_id`
- `idx_attendance_sessions_teacher_id`
- `idx_attendance_records_session_id`
- `idx_assignments_section_id`
- `idx_submissions_assignment_id`, `idx_submissions_student_id`
- `idx_exams_section_date`
- `idx_results_exam_id`, `idx_results_student_id`
- `idx_timetable_section`
- `idx_complaints_student_id`, `idx_complaints_department_id`
- `idx_complaint_history_complaint_id`
- `idx_ai_conversations_user`
- `idx_ai_messages_conversation`
- `idx_ai_risk_student_section`
- `idx_audit_logs_actor_id`

### 3.2 Compound & Filtering Indexes
- **`idx_attendance_sessions_section_date`**: `(section_id, session_date DESC)` — Accelerates section attendance logs and historical calendar queries.
- **`idx_attendance_records_student_status`**: `(student_id, status)` — Accelerates student cumulative attendance percentage computation.
- **`idx_timetable_room_day_time`**: `(room_id, day_of_week, start_time, end_time)` — Optimizes timetable conflict checking and room schedule lookup.
- **`idx_complaints_status_priority`**: `(status, priority)` — Optimizes department admin queue filtering.
- **`idx_announcements_audience`**: `(target_audience, target_id, is_published)` — Speeds up personalized announcement retrieval for students and teachers.
- **`idx_audit_logs_created_at`**: `(created_at DESC)` — Speeds up security audit monitoring dashboards.

### 3.3 Partial Indexes (Storage & Cache Optimization)
- **`idx_users_is_active`**: `ON users(is_active) WHERE is_active = TRUE` — Indexes only active users for authentication lookups.
- **`idx_academic_sessions_active`**: `ON academic_sessions(is_active) WHERE is_active = TRUE` — Rapid identification of current active semester.
- **`idx_notifications_user_unread`**: `ON notifications(user_id) WHERE is_read = FALSE` — Instant retrieval of unread notifications and badge counts without scanning thousands of read notices.
- **`idx_ai_risk_flagged`**: `ON ai_risk_assessments(risk_band) WHERE is_flagged = TRUE` — Speeds up executive early-warning dashboards.
