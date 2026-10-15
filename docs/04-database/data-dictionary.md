# UniSmart AI — Complete Data Dictionary

This document provides the authoritative PostgreSQL data dictionary for **UniSmart AI**. It details all 32 normalized relational tables, attributes, data types, nullability, defaults, key constraints, and business descriptions strictly adhering to Third Normal Form (3NF).

---

## Index of Relational Tables

| # | Table Name | Operational Domain | Primary Key | Description |
|---|---|---|---|---|
| 1 | `users` | Identity & RBAC | `id` (BIGINT) | Master authentication and user identity |
| 2 | `roles` | Identity & RBAC | `id` (BIGINT) | System security roles (`super_admin`, `student`, etc.) |
| 3 | `permissions` | Identity & RBAC | `id` (BIGINT) | Fine-grained capability definitions |
| 4 | `user_roles` | Identity & RBAC | `(user_id, role_id)` | M:N association mapping users to roles |
| 5 | `role_permissions` | Identity & RBAC | `(role_id, permission_id)` | M:N mapping granting permissions to roles |
| 6 | `faculties` | Academic Structure | `id` (BIGINT) | Top-level academic divisions |
| 7 | `departments` | Academic Structure | `id` (BIGINT) | Academic departments under faculties |
| 8 | `programs` | Academic Structure | `id` (BIGINT) | Degree programs offered by departments |
| 9 | `academic_sessions` | Academic Structure | `id` (BIGINT) | Semester terms (e.g. Fall 2026) |
| 10 | `students` | Profiles | `id` (BIGINT) | Student academic profiles (1:1 with users) |
| 11 | `teachers` | Profiles | `id` (BIGINT) | Faculty member profiles (1:1 with users) |
| 12 | `rooms` | Facilities | `id` (BIGINT) | Campus physical room inventory |
| 13 | `courses` | Course Catalog | `id` (BIGINT) | Academic course definitions |
| 14 | `course_prerequisites` | Course Catalog | `(course_id, prerequisite_id)` | Prerequisite dependency graph |
| 15 | `sections` | Course Delivery | `id` (BIGINT) | Term-specific course offerings |
| 16 | `enrollments` | Student Registration | `id` (BIGINT) | Student course registrations and final grades |
| 17 | `attendance_sessions` | Attendance | `id` (BIGINT) | Scheduled roll call events |
| 18 | `attendance_records` | Attendance | `id` (BIGINT) | Per-student roll call status |
| 19 | `assignments` | Coursework | `id` (BIGINT) | Homework and coursework tasks |
| 20 | `submissions` | Coursework | `id` (BIGINT) | Student submission uploads and scoring |
| 21 | `questions` | Question Bank | `id` (BIGINT) | Question bank with Bloom's taxonomy & AI status |
| 22 | `exams` | Examinations | `id` (BIGINT) | Exam schedule and weightages |
| 23 | `results` | Examinations | `id` (BIGINT) | Per-student exam score entries |
| 24 | `timetable_slots` | Timetable | `id` (BIGINT) | Weekly lecture room allocations |
| 25 | `complaints` | Service Desk | `id` (BIGINT) | Student grievances and AI triage |
| 26 | `complaint_status_history` | Service Desk | `id` (BIGINT) | Grievance lifecycle audit log |
| 27 | `announcements` | Communication | `id` (BIGINT) | Broadcast messages and alerts |
| 28 | `notifications` | Communication | `id` (BIGINT) | User-targeted notifications |
| 29 | `ai_conversations` | AI Copilot | `id` (BIGINT) | Copilot chat session metadata |
| 30 | `ai_messages` | AI Copilot | `id` (BIGINT) | Copilot prompt/response history with citations |
| 31 | `ai_risk_assessments` | AI Decision Support | `id` (BIGINT) | Early-warning student risk scoring |
| 32 | `audit_logs` | Governance | `id` (BIGINT) | Immutable security audit trail |

---

## 1. Identity & RBAC Domain

### 1.1 Table: `users`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `email` | VARCHAR(255) | No | None | **UK**, Valid email format regex check |
| `password_hash` | VARCHAR(255) | No | None | bcrypt password hash |
| `first_name` | VARCHAR(100) | No | None | Legal first name |
| `last_name` | VARCHAR(100) | No | None | Legal last name |
| `phone_number` | VARCHAR(30) | Yes | NULL | Contact mobile number |
| `avatar_url` | TEXT | Yes | NULL | Profile image link |
| `is_active` | BOOLEAN | No | TRUE | Account status flag |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Account creation time |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Automatic trigger update |

### 1.2 Table: `roles`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `name` | VARCHAR(50) | No | None | **UK** (`super_admin`, `department_admin`, `teacher`, `student`) |
| `display_name` | VARCHAR(100) | No | None | Human-readable role label |
| `description` | TEXT | Yes | NULL | Role scope summary |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 1.3 Table: `permissions`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `code` | VARCHAR(100) | No | None | **UK** (e.g. `attendance:mark`, `courses:manage`) |
| `module` | VARCHAR(50) | No | None | Operational subsystem |
| `description` | TEXT | Yes | NULL | Capability explanation |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 1.4 Table: `user_roles`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `user_id` | BIGINT | No | None | **PK, FK** -> `users(id)` ON DELETE CASCADE |
| `role_id` | BIGINT | No | None | **PK, FK** -> `roles(id)` ON DELETE RESTRICT |
| `assigned_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Assignment time |
| `assigned_by` | BIGINT | Yes | NULL | **FK** -> `users(id)` ON DELETE SET NULL |

### 1.5 Table: `role_permissions`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `role_id` | BIGINT | No | None | **PK, FK** -> `roles(id)` ON DELETE CASCADE |
| `permission_id` | BIGINT | No | None | **PK, FK** -> `permissions(id)` ON DELETE CASCADE |
| `granted_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Grant timestamp |

---

## 2. University Academic Structure Domain

### 2.1 Table: `faculties`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `name` | VARCHAR(150) | No | None | **UK**, Full faculty name |
| `code` | VARCHAR(20) | No | None | **UK**, Faculty acronym (e.g. FCIT) |
| `description` | TEXT | Yes | NULL | Mission & domain summary |
| `dean_id` | BIGINT | Yes | NULL | **FK** -> `users(id)` ON DELETE SET NULL |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 2.2 Table: `departments`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `faculty_id` | BIGINT | No | None | **FK** -> `faculties(id)` ON DELETE RESTRICT |
| `name` | VARCHAR(150) | No | None | Department name |
| `code` | VARCHAR(20) | No | None | **UK**, Department code (e.g. CS, SE) |
| `head_of_department_id` | BIGINT | Yes | NULL | **FK** -> `users(id)` ON DELETE SET NULL |
| `office_location` | VARCHAR(100) | Yes | NULL | Physical office |
| `contact_email` | VARCHAR(255) | Yes | NULL | Contact email (regex validated) |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 2.3 Table: `programs`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `department_id` | BIGINT | No | None | **FK** -> `departments(id)` ON DELETE RESTRICT |
| `name` | VARCHAR(150) | No | None | Program title (e.g. BS Computer Science) |
| `code` | VARCHAR(30) | No | None | **UK**, Degree acronym (e.g. BSCS) |
| `degree_level` | VARCHAR(50) | No | None | CHECK: `Undergraduate`, `Graduate`, `Postgraduate`, `Doctorate`, `Diploma` |
| `total_semesters` | INT | No | 8 | CHECK: Between 1 and 12 |
| `total_credit_hours`| INT | No | None | CHECK: > 0 |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 2.4 Table: `academic_sessions`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `name` | VARCHAR(100) | No | None | **UK**, Term label (e.g. Fall 2026) |
| `code` | VARCHAR(30) | No | None | **UK**, Term code (e.g. F26) |
| `start_date` | DATE | No | None | Term start |
| `end_date` | DATE | No | None | Term end, CHECK: `end_date > start_date` |
| `is_active` | BOOLEAN | No | FALSE | Active semester toggle |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

---

## 3. Student & Faculty Profiles Domain

### 3.1 Table: `students`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `user_id` | BIGINT | No | None | **UK, FK** -> `users(id)` ON DELETE CASCADE |
| `roll_number` | VARCHAR(50) | No | None | **UK**, Institutional roll number |
| `registration_no`| VARCHAR(50) | No | None | **UK**, Registrar registration number |
| `program_id` | BIGINT | No | None | **FK** -> `programs(id)` ON DELETE RESTRICT |
| `current_semester`| INT | No | 1 | CHECK: 1 to 12 |
| `cgpa` | NUMERIC(3, 2)| No | 0.00 | CHECK: 0.00 to 4.00 |
| `admission_date` | DATE | No | CURRENT_DATE | Admission date |
| `status` | VARCHAR(30) | No | 'active' | CHECK: `active`, `suspended`, `graduated`, `withdrawn`, `on_leave` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 3.2 Table: `teachers`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `user_id` | BIGINT | No | None | **UK, FK** -> `users(id)` ON DELETE CASCADE |
| `employee_id` | VARCHAR(50) | No | None | **UK**, Institutional staff ID |
| `department_id` | BIGINT | No | None | **FK** -> `departments(id)` ON DELETE RESTRICT |
| `designation` | VARCHAR(100) | No | None | Academic rank (e.g. Professor) |
| `qualification` | VARCHAR(200) | Yes | NULL | Highest degree earned |
| `specialization` | VARCHAR(200) | Yes | NULL | Domain of expertise |
| `joining_date` | DATE | No | CURRENT_DATE | Employment start date |
| `status` | VARCHAR(30) | No | 'active' | CHECK: `active`, `on_leave`, `resigned`, `retired` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

---

## 4. Facilities, Courses, Prerequisites & Sections Domain

### 4.1 Table: `rooms`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `room_number` | VARCHAR(50) | No | None | Room identifier |
| `building` | VARCHAR(100) | No | None | Campus building, **UK(building, room_number)** |
| `floor` | INT | No | 1 | Floor number |
| `capacity` | INT | No | None | Seating limit, CHECK: > 0 |
| `room_type` | VARCHAR(50) | No | 'lecture_hall'| CHECK: `lecture_hall`, `lab`, `seminar_hall`, `auditorium`, `classroom` |
| `is_active` | BOOLEAN | No | TRUE | Active status |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 4.2 Table: `courses`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `course_code` | VARCHAR(20) | No | None | **UK**, Course catalog code (e.g. CS-201) |
| `title` | VARCHAR(200) | No | None | Course title |
| `credit_hours` | INT | No | 3 | CHECK: 1 to 6 |
| `lecture_hours` | INT | No | 3 | Weekly theory hours, CHECK: >= 0 |
| `lab_hours` | INT | No | 0 | Weekly lab hours, CHECK: >= 0 |
| `department_id` | BIGINT | No | None | **FK** -> `departments(id)` ON DELETE RESTRICT |
| `description` | TEXT | Yes | NULL | Catalog summary |
| `syllabus` | TEXT | Yes | NULL | Week-by-week syllabus |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 4.3 Table: `course_prerequisites`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `course_id` | BIGINT | No | None | **PK, FK** -> `courses(id)` ON DELETE CASCADE |
| `prerequisite_course_id` | BIGINT | No | None | **PK, FK** -> `courses(id)` ON DELETE RESTRICT |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | CHECK: `course_id <> prerequisite_course_id` |

### 4.4 Table: `sections`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `course_id` | BIGINT | No | None | **FK** -> `courses(id)` ON DELETE RESTRICT |
| `session_id` | BIGINT | No | None | **FK** -> `academic_sessions(id)` ON DELETE RESTRICT |
| `teacher_id` | BIGINT | Yes | NULL | **FK** -> `teachers(id)` ON DELETE SET NULL |
| `section_name` | VARCHAR(20) | No | None | **UK(course_id, session_id, section_name)** |
| `max_capacity` | INT | No | 50 | CHECK: > 0 |
| `status` | VARCHAR(20) | No | 'open' | CHECK: `open`, `closed`, `archived` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

---

## 5. Enrollments, Attendance & Timetable Domain

### 5.1 Table: `enrollments`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `student_id` | BIGINT | No | None | **FK** -> `students(id)` ON DELETE RESTRICT |
| `section_id` | BIGINT | No | None | **FK** -> `sections(id)` ON DELETE RESTRICT |
| `enrollment_date` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Enrollment time |
| `status` | VARCHAR(30) | No | 'enrolled' | CHECK: `enrolled`, `dropped`, `completed`, `withdrawn` |
| `final_numeric_score`| NUMERIC(5, 2)| Yes| NULL | CHECK: 0.00 to 100.00 |
| `grade` | VARCHAR(5) | Yes | NULL | Letter grade (`A+` to `F`, `W`, `I`) |
| `grade_points` | NUMERIC(3, 2)| Yes | NULL | CHECK: 0.00 to 4.00 |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
*Constraints*: **UK(student_id, section_id)**; Enforces trigger preventing multi-section course enrollment in the same term.

### 5.2 Table: `attendance_sessions`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `section_id` | BIGINT | No | None | **FK** -> `sections(id)` ON DELETE RESTRICT |
| `teacher_id` | BIGINT | No | None | **FK** -> `teachers(id)` ON DELETE RESTRICT |
| `room_id` | BIGINT | Yes | NULL | **FK** -> `rooms(id)` ON DELETE SET NULL |
| `session_date` | DATE | No | CURRENT_DATE | Lecture date |
| `slot_number` | INT | No | 1 | CHECK: 1 to 12 |
| `topic_covered`| VARCHAR(255) | Yes | NULL | Lecture content summary |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
*Constraint*: **UK(section_id, session_date, slot_number)**.

### 5.3 Table: `attendance_records`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `session_id` | BIGINT | No | None | **FK** -> `attendance_sessions(id)` ON DELETE CASCADE |
| `student_id` | BIGINT | No | None | **FK** -> `students(id)` ON DELETE RESTRICT |
| `status` | VARCHAR(20) | No | 'present' | CHECK: `present`, `absent`, `late`, `excused` |
| `remarks` | VARCHAR(255) | Yes | NULL | Instructor remark |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
*Constraints*: **UK(session_id, student_id)**; Enforces section enrollment membership trigger.

### 5.4 Table: `timetable_slots`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `section_id` | BIGINT | No | None | **FK** -> `sections(id)` ON DELETE CASCADE |
| `room_id` | BIGINT | No | None | **FK** -> `rooms(id)` ON DELETE RESTRICT |
| `day_of_week` | VARCHAR(20) | No | None | CHECK: `monday` through `sunday` |
| `start_time` | TIME | No | None | Slot start time |
| `end_time` | TIME | No | None | Slot end time, CHECK: `end_time > start_time` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
*Constraints*: **UK(room_id, day_of_week, start_time)**; Enforces room and instructor collision prevention triggers.

---

## 6. Coursework, Question Bank, Exams & Results Domain

### 6.1 Table: `assignments`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `section_id` | BIGINT | No | None | **FK** -> `sections(id)` ON DELETE CASCADE |
| `teacher_id` | BIGINT | No | None | **FK** -> `teachers(id)` ON DELETE RESTRICT |
| `title` | VARCHAR(255) | No | None | Assignment title |
| `description` | TEXT | Yes | NULL | Instructions |
| `due_date` | TIMESTAMPTZ | No | None | Submission deadline |
| `max_marks` | NUMERIC(5, 2)| No | 100.00 | Total points, CHECK: > 0 |
| `attachment_url`| TEXT | Yes | NULL | Attached brief or rubric |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 6.2 Table: `submissions`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `assignment_id`| BIGINT | No | None | **FK** -> `assignments(id)` ON DELETE CASCADE |
| `student_id` | BIGINT | No | None | **FK** -> `students(id)` ON DELETE RESTRICT |
| `submitted_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Submission timestamp |
| `submission_text`| TEXT | Yes | NULL | Solution text |
| `attachment_url`| TEXT | Yes | NULL | Submitted file link |
| `marks_obtained`| NUMERIC(5, 2)| Yes| NULL | Score awarded, CHECK: >= 0 |
| `feedback` | TEXT | Yes | NULL | Teacher comments |
| `graded_by` | BIGINT | Yes | NULL | **FK** -> `teachers(id)` ON DELETE SET NULL |
| `graded_at` | TIMESTAMPTZ | Yes | NULL | Evaluation time |
| `status` | VARCHAR(30) | No | 'submitted' | CHECK: `submitted`, `late`, `graded`, `resubmitted` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
*Constraints*: **UK(assignment_id, student_id)**; Enforces `marks_obtained <= assignment.max_marks` trigger.

### 6.3 Table: `questions` (Question Bank)
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `course_id` | BIGINT | No | None | **FK** -> `courses(id)` ON DELETE CASCADE |
| `creator_id` | BIGINT | Yes | NULL | **FK** -> `teachers(id)` ON DELETE SET NULL |
| `question_text`| TEXT | No | None | Assessment question stem |
| `question_type`| VARCHAR(30) | No | 'mcq' | CHECK: `mcq`, `short_answer`, `essay`, `true_false`, `code` |
| `bloom_taxonomy_level`| VARCHAR(30)| No| 'Remember'| CHECK: `Remember`, `Understand`, `Apply`, `Analyze`, `Evaluate`, `Create` |
| `difficulty` | VARCHAR(20) | No | 'medium' | CHECK: `easy`, `medium`, `hard` |
| `options` | JSONB | Yes | NULL | MCQ answer choices array |
| `correct_answer`| TEXT | Yes | NULL | Key / correct response |
| `explanation` | TEXT | Yes | NULL | Detailed rationale |
| `is_ai_generated`| BOOLEAN | No | FALSE | Origin flag |
| `approval_status`| VARCHAR(20)| No | 'approved' | CHECK: `draft`, `pending_review`, `approved`, `rejected` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 6.4 Table: `exams`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `section_id` | BIGINT | No | None | **FK** -> `sections(id)` ON DELETE CASCADE |
| `exam_type` | VARCHAR(30) | No | None | CHECK: `midterm`, `final`, `quiz`, `lab_exam` |
| `title` | VARCHAR(150) | No | None | Exam title |
| `exam_date` | DATE | No | None | Exam date |
| `start_time` | TIME | No | None | Start time |
| `end_time` | TIME | No | None | End time, CHECK: `end_time > start_time` |
| `room_id` | BIGINT | Yes | NULL | **FK** -> `rooms(id)` ON DELETE SET NULL |
| `total_marks` | NUMERIC(5, 2)| No | 100.00 | Total marks, CHECK: > 0 |
| `weightage_percent`| NUMERIC(5, 2)| No| 20.00 | Course weightage, CHECK: 0 to 100 |
| `is_published` | BOOLEAN | No | FALSE | Transcript visibility |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 6.5 Table: `results`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `exam_id` | BIGINT | No | None | **FK** -> `exams(id)` ON DELETE CASCADE |
| `student_id` | BIGINT | No | None | **FK** -> `students(id)` ON DELETE RESTRICT |
| `marks_obtained`| NUMERIC(5, 2)| No | None | Score awarded, CHECK: >= 0 |
| `grade_letter` | VARCHAR(5) | Yes | NULL | Letter grade (`A+` to `F`) |
| `remarks` | VARCHAR(255) | Yes | NULL | Examiner remark |
| `published_at` | TIMESTAMPTZ | Yes | NULL | Publication time |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
*Constraints*: **UK(exam_id, student_id)**; Enforces `marks_obtained <= exam.total_marks` trigger.

---

## 7. Complaints, Governance & Communication Domain

### 7.1 Table: `complaints`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `student_id` | BIGINT | No | None | **FK** -> `students(id)` ON DELETE CASCADE |
| `department_id` | BIGINT | Yes | NULL | **FK** -> `departments(id)` ON DELETE SET NULL |
| `category` | VARCHAR(50) | No | None | CHECK: `academic`, `facilities`, `administrative`, `harassment`, `examination`, `library`, `other` |
| `title` | VARCHAR(200) | No | None | Complaint subject |
| `description` | TEXT | No | None | Grievance description |
| `priority` | VARCHAR(20) | No | 'medium' | CHECK: `low`, `medium`, `high`, `urgent` |
| `status` | VARCHAR(30) | No | 'open' | CHECK: `open`, `assigned`, `in_progress`, `resolved`, `closed`, `rejected` |
| `assigned_to` | BIGINT | Yes | NULL | **FK** -> `users(id)` ON DELETE SET NULL |
| `resolution_notes`| TEXT | Yes | NULL | Official closing notes |
| `ai_predicted_category`| VARCHAR(50)| Yes | NULL | Category suggested by NLP |
| `ai_urgency_score`| NUMERIC(3, 2)| Yes| NULL | Urgency metric (0.00 to 1.00) |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 7.2 Table: `complaint_status_history`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `complaint_id` | BIGINT | No | None | **FK** -> `complaints(id)` ON DELETE CASCADE |
| `changed_by` | BIGINT | Yes | NULL | **FK** -> `users(id)` ON DELETE SET NULL |
| `old_status` | VARCHAR(30) | Yes | NULL | Status prior to change |
| `new_status` | VARCHAR(30) | No | None | Transitioned status |
| `comment` | TEXT | Yes | NULL | Remarks or resolution update |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 7.3 Table: `announcements`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `author_id` | BIGINT | No | None | **FK** -> `users(id)` ON DELETE RESTRICT |
| `target_audience`| VARCHAR(30)| No | 'all' | CHECK: `all`, `students`, `teachers`, `department`, `program`, `section` |
| `target_id` | BIGINT | Yes | NULL | Target group identifier |
| `title` | VARCHAR(255) | No | None | Broadcast title |
| `content` | TEXT | No | None | Broadcast body |
| `priority` | VARCHAR(20) | No | 'standard'| CHECK: `low`, `standard`, `high`, `urgent` |
| `is_published` | BOOLEAN | No | TRUE | Publication flag |
| `published_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Time broadcasted |
| `expires_at` | TIMESTAMPTZ | Yes | NULL | CHECK: `expires_at IS NULL OR expires_at > published_at` |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

### 7.4 Table: `notifications`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `user_id` | BIGINT | No | None | **FK** -> `users(id)` ON DELETE CASCADE |
| `title` | VARCHAR(200) | No | None | Alert title |
| `message` | TEXT | No | None | Notification content |
| `type` | VARCHAR(50) | No | 'system' | CHECK: `system`, `attendance_warning`, `assignment_due`, `result_published`, `complaint_update`, `announcement` |
| `reference_entity`| VARCHAR(50)| Yes | NULL | Associated entity table |
| `reference_id` | BIGINT | Yes | NULL | Target row id |
| `is_read` | BOOLEAN | No | FALSE | Read status flag |
| `read_at` | TIMESTAMPTZ | Yes | NULL | Timestamp read |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp |

---

## 8. AI Copilot, Risk Scoring & Audit Domain

### 8.1 Table: `ai_conversations`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `user_id` | BIGINT | No | None | **FK** -> `users(id)` ON DELETE CASCADE |
| `title` | VARCHAR(255) | No | 'New Conversation' | Thread title |
| `model_name` | VARCHAR(100) | No | 'gpt-4o-mini' | Orchestrated model |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Session initiation |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Last interaction |

### 8.2 Table: `ai_messages`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `conversation_id`| BIGINT | No | None | **FK** -> `ai_conversations(id)` ON DELETE CASCADE |
| `sender_role` | VARCHAR(20) | No | None | CHECK: `user`, `assistant`, `system` |
| `content` | TEXT | No | None | Message body |
| `sources` | JSONB | Yes | NULL | Grounded RAG citations and references |
| `latency_ms` | INT | Yes | NULL | Processing duration in milliseconds |
| `feedback_rating`| INT | Yes | NULL | CHECK: `1` (positive) or `-1` (negative) |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Message timestamp |

### 8.3 Table: `ai_risk_assessments`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `student_id` | BIGINT | No | None | **FK** -> `students(id)` ON DELETE CASCADE |
| `section_id` | BIGINT | No | None | **FK** -> `sections(id)` ON DELETE CASCADE |
| `attendance_rate`| NUMERIC(5, 2)| No| None | CHECK: 0.00 to 100.00 |
| `assessment_average`| NUMERIC(5, 2)| Yes| NULL | CHECK: 0.00 to 100.00 |
| `risk_band` | VARCHAR(20) | No | None | CHECK: `low`, `moderate`, `high` |
| `risk_factors` | JSONB | Yes | NULL | Explainable factors array |
| `is_flagged` | BOOLEAN | No | FALSE | Active warning flag |
| `assessed_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Assessment timestamp |

### 8.4 Table: `audit_logs`
| Column | Type | Nullable | Default | Constraints & Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | **PK** |
| `actor_id` | BIGINT | Yes | NULL | **FK** -> `users(id)` ON DELETE SET NULL |
| `action` | VARCHAR(100) | No | None | Executed event (e.g. `GRADE_CHANGE`, `LOGIN`) |
| `entity_name` | VARCHAR(100) | No | None | Target table name |
| `entity_id` | VARCHAR(100) | Yes | NULL | Target primary key value |
| `old_values` | JSONB | Yes | NULL | Pre-modification snapshot |
| `new_values` | JSONB | Yes | NULL | Post-modification snapshot |
| `ip_address` | VARCHAR(45) | Yes | NULL | Client IP address (IPv4 / IPv6) |
| `user_agent` | TEXT | Yes | NULL | Client browser string |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Audit timestamp |
