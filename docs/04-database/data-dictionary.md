# Data Dictionary

This document details the primary PostgreSQL table definitions, column specifications, data types, nullability, defaults, and constraints for **UniSmart AI**.

---

## 1. Table: `users`
Represents core system identity across all roles.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `email` | VARCHAR(255) | No | None | Unique user login email (lowercase) |
| `password_hash` | VARCHAR(255) | No | None | bcrypt hashed password |
| `first_name` | VARCHAR(100) | No | None | User legal first name |
| `last_name` | VARCHAR(100) | No | None | User legal last name |
| `phone_number` | VARCHAR(30) | Yes | NULL | Contact mobile number |
| `is_active` | BOOLEAN | No | TRUE | Account active/disabled flag |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Account creation timestamp |
| `updated_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Last record modification timestamp |

---

## 2. Table: `students`
Student profile details linked 1-to-1 with a user.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `user_id` | BIGINT | No | None | FK -> `users(id)` ON DELETE CASCADE |
| `roll_number` | VARCHAR(50) | No | None | Unique university roll number (e.g. BSCS-F22-042) |
| `registration_no`| VARCHAR(50) | No | None | Official registrar registration number |
| `program_id` | BIGINT | No | None | FK -> `programs(id)` ON DELETE RESTRICT |
| `current_semester`| INT | No | 1 | Current academic semester (1 to 8) |
| `cgpa` | NUMERIC(3,2)| No | 0.00 | Cumulative Grade Point Average (0.00 - 4.00) |
| `admission_date` | DATE | No | CURRENT_DATE | University admission date |

---

## 3. Table: `teachers`
Faculty profile details linked 1-to-1 with a user.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `user_id` | BIGINT | No | None | FK -> `users(id)` ON DELETE CASCADE |
| `employee_id` | VARCHAR(50) | No | None | Unique employee identifier |
| `department_id` | BIGINT | No | None | FK -> `departments(id)` ON DELETE RESTRICT |
| `designation` | VARCHAR(100) | No | None | Academic rank (Lecturer, Assistant Professor, etc.) |
| `qualification` | VARCHAR(200) | Yes | NULL | Highest degree earned (PhD, MS, etc.) |

---

## 4. Table: `courses`
Academic courses catalog.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `course_code` | VARCHAR(20) | No | None | Unique course code (e.g. CS-201) |
| `title` | VARCHAR(200) | No | None | Course title |
| `credit_hours` | INT | No | 3 | Total credit hours (1 to 6) |
| `lecture_hours` | INT | No | 3 | Weekly lecture credit hours |
| `lab_hours` | INT | No | 0 | Weekly laboratory credit hours |
| `department_id` | BIGINT | No | None | FK -> `departments(id)` |
| `description` | TEXT | Yes | NULL | Course description and syllabus summary |

---

## 5. Table: `attendance_sessions`
Represents an individual lecture roll call event.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `section_id` | BIGINT | No | None | FK -> `sections(id)` ON DELETE RESTRICT |
| `teacher_id` | BIGINT | No | None | FK -> `teachers(id)` (Instructor who took roll call) |
| `session_date` | DATE | No | CURRENT_DATE | Date lecture occurred |
| `slot_number` | INT | No | 1 | Timetable slot number |
| `topic_covered` | VARCHAR(255) | Yes | NULL | Lecture topic summary |
| `created_at` | TIMESTAMPTZ | No | CURRENT_TIMESTAMP | Timestamp record was captured |

---

## 6. Table: `attendance_records`
Individual student status within an attendance session.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `session_id` | BIGINT | No | None | FK -> `attendance_sessions(id)` ON DELETE CASCADE |
| `student_id` | BIGINT | No | None | FK -> `students(id)` ON DELETE RESTRICT |
| `status` | VARCHAR(20) | No | 'present' | Status: `present`, `absent`, `late`, `excused` |
| `remarks` | VARCHAR(255) | Yes | NULL | Optional instructor remarks |

*Constraint*: `UNIQUE(session_id, student_id)` prevents multiple attendance entries for the same student in a single lecture session.

---

## 7. Table: `timetable_slots`
Weekly schedule allocations for lectures.

| Column | Data Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | No | Auto | Primary Key |
| `section_id` | BIGINT | No | None | FK -> `sections(id)` ON DELETE RESTRICT |
| `room_id` | BIGINT | No | None | FK -> `rooms(id)` ON DELETE RESTRICT |
| `day_of_week` | VARCHAR(20) | No | None | Day: `monday`, `tuesday`, `wednesday`, `thursday`, `friday`, `saturday` |
| `start_time` | TIME | No | None | Slot start time (e.g. 09:00:00) |
| `end_time` | TIME | No | None | Slot end time (e.g. 10:30:00) |

*Constraint*: `CHECK (end_time > start_time)`.
