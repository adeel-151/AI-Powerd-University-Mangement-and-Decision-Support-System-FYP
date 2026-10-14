# Database Constraints & Performance Indexes

This document details all business integrity constraints (Unique, Check) and database performance indexes implemented in the PostgreSQL database for **UniSmart AI**.

---

## 1. Integrity Constraints

### 1.1 Composite Unique Constraints
- **`uq_attendance_record`**: `UNIQUE (session_id, student_id)` on `attendance_records`.
  - *Purpose*: Eliminates the possibility of recording duplicate attendance statuses for a student in the same lecture.
- **`uq_student_section_enrollment`**: `UNIQUE (student_id, section_id)` on `enrollments`.
  - *Purpose*: Prevents enrolling a student multiple times into the same course section.
- **`uq_timetable_room_time`**: `UNIQUE (room_id, day_of_week, start_time)` on `timetable_slots`.
  - *Purpose*: Enforces hard database-level prevention of room double-booking on identical start slots.
- **`uq_attendance_session_slot`**: `UNIQUE (section_id, session_date, slot_number)` on `attendance_sessions`.
  - *Purpose*: Prevents creating duplicate attendance sessions for the same class and time slot.

### 1.2 Check Constraints
- **`chk_user_email`**: `CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')` on `users`.
  - *Purpose*: Guarantees valid RFC email syntax.
- **`chk_attendance_status`**: `CHECK (status IN ('present', 'absent', 'late', 'excused'))` on `attendance_records`.
  - *Purpose*: Restricts status values to the four supported academic states.
- **`chk_timetable_times`**: `CHECK (end_time > start_time)` on `timetable_slots`.
  - *Purpose*: Ensures chronological consistency of class durations.
- **`chk_student_cgpa`**: `CHECK (cgpa >= 0.00 AND cgpa <= 4.00)` on `students`.
  - *Purpose*: Enforces valid 4.0 GPA scale bounds.

---

## 2. Performance Indexes

Indexes are strategically placed on foreign keys and frequently queried filter/sort columns:

### 2.1 B-Tree Indexes
```sql
-- Fast user lookup during authentication
CREATE INDEX idx_users_email ON users(email);

-- Fast enrollment lookups for student dashboard
CREATE INDEX idx_enrollments_student ON enrollments(student_id);
CREATE INDEX idx_enrollments_section ON enrollments(section_id);

-- Attendance aggregation speedups (calculating cumulative percentage)
CREATE INDEX idx_attendance_records_student ON attendance_records(student_id);
CREATE INDEX idx_attendance_records_session ON attendance_records(session_id);
CREATE INDEX idx_attendance_sessions_section_date ON attendance_sessions(section_id, session_date);

-- Timetable query speedups (weekly schedule rendering)
CREATE INDEX idx_timetable_section ON timetable_slots(section_id);
CREATE INDEX idx_timetable_room_day ON timetable_slots(room_id, day_of_week);

-- Notifications unread lookup
CREATE INDEX idx_notifications_user_unread ON notifications(user_id) WHERE is_read = FALSE;

-- Audit logs chronological review
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
```

### 2.2 Partial Indexes
- `idx_notifications_user_unread`: Speeds up badge counts (e.g. `WHERE user_id = $1 AND is_read = false`) by indexing only unread notifications, keeping index size minimal.
