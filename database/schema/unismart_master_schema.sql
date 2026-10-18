-- ======================================================================
-- UNISMART AI — COMPLETE CONSOLIDATED POSTGRESQL MASTER SCHEMA
-- AI-Powered University Management & Decision Support System (FYP 2026)
-- Third Normal Form (3NF) Relational Architecture
-- ======================================================================

BEGIN;

-- ----------------------------------------------------------------------
-- 00. EXTENSIONS & FUNCTIONS
-- ----------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

CREATE OR REPLACE FUNCTION update_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------
-- 01. IDENTITY, ROLES & PERMISSIONS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(30),
    avatar_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT chk_users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS roles (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_roles_name UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS permissions (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL,
    module VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_permissions_code UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    assigned_by BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE ON UPDATE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE ON UPDATE CASCADE,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (role_id, permission_id)
);

-- ----------------------------------------------------------------------
-- 02. FACULTIES & DEPARTMENTS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS faculties (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(20) NOT NULL,
    description TEXT,
    dean_id BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_faculties_name UNIQUE (name),
    CONSTRAINT uq_faculties_code UNIQUE (code)
);

CREATE TRIGGER trg_faculties_updated_at
BEFORE UPDATE ON faculties
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS departments (
    id BIGSERIAL PRIMARY KEY,
    faculty_id BIGINT NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(20) NOT NULL,
    head_of_department_id BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    office_location VARCHAR(100),
    contact_email VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_departments_code UNIQUE (code),
    CONSTRAINT chk_departments_email CHECK (contact_email IS NULL OR contact_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE TRIGGER trg_departments_updated_at
BEFORE UPDATE ON departments
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- 03. PROGRAMS & ACADEMIC SESSIONS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS programs (
    id BIGSERIAL PRIMARY KEY,
    department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(30) NOT NULL,
    degree_level VARCHAR(50) NOT NULL,
    total_semesters INT NOT NULL DEFAULT 8,
    total_credit_hours INT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_programs_code UNIQUE (code),
    CONSTRAINT chk_programs_semesters CHECK (total_semesters BETWEEN 1 AND 12),
    CONSTRAINT chk_programs_credit_hours CHECK (total_credit_hours > 0),
    CONSTRAINT chk_programs_degree_level CHECK (degree_level IN ('Undergraduate', 'Graduate', 'Postgraduate', 'Doctorate', 'Diploma'))
);

CREATE TRIGGER trg_programs_updated_at
BEFORE UPDATE ON programs
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS academic_sessions (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(30) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_academic_sessions_name UNIQUE (name),
    CONSTRAINT uq_academic_sessions_code UNIQUE (code),
    CONSTRAINT chk_academic_sessions_dates CHECK (end_date > start_date)
);

CREATE TRIGGER trg_academic_sessions_updated_at
BEFORE UPDATE ON academic_sessions
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- 04. STUDENTS & TEACHERS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS students (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    roll_number VARCHAR(50) NOT NULL,
    registration_no VARCHAR(50) NOT NULL,
    program_id BIGINT NOT NULL REFERENCES programs(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    current_semester INT NOT NULL DEFAULT 1,
    cgpa NUMERIC(3, 2) NOT NULL DEFAULT 0.00,
    admission_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    gender VARCHAR(20),
    date_of_birth DATE,
    cnic VARCHAR(30),
    father_name VARCHAR(100),
    guardian_phone VARCHAR(30),
    address TEXT,
    city VARCHAR(100),
    admission_quota VARCHAR(50) DEFAULT 'merit',
    previous_degree VARCHAR(100),
    previous_marks_percentage NUMERIC(5, 2),
    previous_gpa NUMERIC(3, 2),
    previous_institution VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_students_user UNIQUE (user_id),
    CONSTRAINT uq_students_roll UNIQUE (roll_number),
    CONSTRAINT uq_students_reg_no UNIQUE (registration_no),
    CONSTRAINT chk_students_semester CHECK (current_semester BETWEEN 1 AND 12),
    CONSTRAINT chk_students_cgpa CHECK (cgpa >= 0.00 AND cgpa <= 4.00),
    CONSTRAINT chk_students_status CHECK (status IN ('active', 'suspended', 'graduated', 'withdrawn', 'on_leave'))
);

CREATE TRIGGER trg_students_updated_at
BEFORE UPDATE ON students
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS teachers (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    employee_id VARCHAR(50) NOT NULL,
    department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    designation VARCHAR(100) NOT NULL,
    qualification VARCHAR(200),
    specialization VARCHAR(200),
    joining_date DATE NOT NULL DEFAULT CURRENT_DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_teachers_user UNIQUE (user_id),
    CONSTRAINT uq_teachers_employee_id UNIQUE (employee_id),
    CONSTRAINT chk_teachers_status CHECK (status IN ('active', 'on_leave', 'resigned', 'retired'))
);

CREATE TRIGGER trg_teachers_updated_at
BEFORE UPDATE ON teachers
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- 05. ROOMS, COURSES & SECTIONS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rooms (
    id BIGSERIAL PRIMARY KEY,
    room_number VARCHAR(50) NOT NULL,
    building VARCHAR(100) NOT NULL,
    floor INT NOT NULL DEFAULT 1,
    capacity INT NOT NULL,
    room_type VARCHAR(50) NOT NULL DEFAULT 'lecture_hall',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_rooms_building_number UNIQUE (building, room_number),
    CONSTRAINT chk_rooms_capacity CHECK (capacity > 0),
    CONSTRAINT chk_rooms_type CHECK (room_type IN ('lecture_hall', 'lab', 'seminar_hall', 'auditorium', 'classroom'))
);

CREATE TRIGGER trg_rooms_updated_at
BEFORE UPDATE ON rooms
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS courses (
    id BIGSERIAL PRIMARY KEY,
    course_code VARCHAR(20) NOT NULL,
    title VARCHAR(200) NOT NULL,
    credit_hours INT NOT NULL DEFAULT 3,
    lecture_hours INT NOT NULL DEFAULT 3,
    lab_hours INT NOT NULL DEFAULT 0,
    department_id BIGINT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    description TEXT,
    syllabus TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_courses_code UNIQUE (course_code),
    CONSTRAINT chk_courses_credits CHECK (credit_hours BETWEEN 1 AND 6),
    CONSTRAINT chk_courses_lecture_hours CHECK (lecture_hours >= 0),
    CONSTRAINT chk_courses_lab_hours CHECK (lab_hours >= 0),
    CONSTRAINT chk_courses_total_hours CHECK (lecture_hours + lab_hours > 0)
);

CREATE TRIGGER trg_courses_updated_at
BEFORE UPDATE ON courses
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS course_prerequisites (
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE ON UPDATE CASCADE,
    prerequisite_course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (course_id, prerequisite_course_id),
    CONSTRAINT chk_no_self_prerequisite CHECK (course_id <> prerequisite_course_id)
);

CREATE TABLE IF NOT EXISTS sections (
    id BIGSERIAL PRIMARY KEY,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    session_id BIGINT NOT NULL REFERENCES academic_sessions(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    teacher_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL ON UPDATE CASCADE,
    section_name VARCHAR(20) NOT NULL,
    max_capacity INT NOT NULL DEFAULT 50,
    status VARCHAR(20) NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_section_course_session UNIQUE (course_id, session_id, section_name),
    CONSTRAINT chk_section_capacity CHECK (max_capacity > 0),
    CONSTRAINT chk_section_status CHECK (status IN ('open', 'closed', 'archived'))
);

CREATE TRIGGER trg_sections_updated_at
BEFORE UPDATE ON sections
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- 06. ENROLLMENTS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS enrollments (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    enrollment_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(30) NOT NULL DEFAULT 'enrolled',
    final_numeric_score NUMERIC(5, 2),
    grade VARCHAR(5),
    grade_points NUMERIC(3, 2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_enrollments_student_section UNIQUE (student_id, section_id),
    CONSTRAINT chk_enrollments_status CHECK (status IN ('enrolled', 'dropped', 'completed', 'withdrawn')),
    CONSTRAINT chk_enrollments_numeric_score CHECK (final_numeric_score IS NULL OR (final_numeric_score >= 0.00 AND final_numeric_score <= 100.00)),
    CONSTRAINT chk_enrollments_grade_points CHECK (grade_points IS NULL OR (grade_points >= 0.00 AND grade_points <= 4.00)),
    CONSTRAINT chk_enrollments_grade_letter CHECK (
        grade IS NULL OR grade IN ('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F', 'I', 'W')
    )
);

CREATE TRIGGER trg_enrollments_updated_at
BEFORE UPDATE ON enrollments
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE FUNCTION check_duplicate_course_session_enrollment()
RETURNS TRIGGER AS $$
DECLARE
    target_course_id BIGINT;
    target_session_id BIGINT;
    existing_count INT;
BEGIN
    IF NEW.status = 'enrolled' THEN
        SELECT course_id, session_id INTO target_course_id, target_session_id
        FROM sections
        WHERE id = NEW.section_id;

        SELECT COUNT(*) INTO existing_count
        FROM enrollments e
        JOIN sections s ON e.section_id = s.id
        WHERE e.student_id = NEW.student_id
          AND s.course_id = target_course_id
          AND s.session_id = target_session_id
          AND e.status = 'enrolled'
          AND e.id <> COALESCE(NEW.id, 0);

        IF existing_count > 0 THEN
            RAISE EXCEPTION 'Student is already enrolled in another section of the same course in this academic session'
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_duplicate_course_session_enrollment
BEFORE INSERT OR UPDATE OF section_id, status ON enrollments
FOR EACH ROW
EXECUTE FUNCTION check_duplicate_course_session_enrollment();

-- ----------------------------------------------------------------------
-- 07. ATTENDANCE
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance_sessions (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    room_id BIGINT REFERENCES rooms(id) ON DELETE SET NULL ON UPDATE CASCADE,
    session_date DATE NOT NULL DEFAULT CURRENT_DATE,
    slot_number INT NOT NULL DEFAULT 1,
    topic_covered VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_attendance_session_slot UNIQUE (section_id, session_date, slot_number),
    CONSTRAINT chk_attendance_slot_number CHECK (slot_number BETWEEN 1 AND 12)
);

CREATE TRIGGER trg_attendance_sessions_updated_at
BEFORE UPDATE ON attendance_sessions
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS attendance_records (
    id BIGSERIAL PRIMARY KEY,
    session_id BIGINT NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE ON UPDATE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'present',
    remarks VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_attendance_record UNIQUE (session_id, student_id),
    CONSTRAINT chk_attendance_status CHECK (status IN ('present', 'absent', 'late', 'excused'))
);

CREATE TRIGGER trg_attendance_records_updated_at
BEFORE UPDATE ON attendance_records
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE FUNCTION check_attendance_student_enrollment()
RETURNS TRIGGER AS $$
DECLARE
    session_sec_id BIGINT;
    is_enrolled BOOLEAN;
BEGIN
    SELECT section_id INTO session_sec_id
    FROM attendance_sessions
    WHERE id = NEW.session_id;

    SELECT EXISTS (
        SELECT 1 FROM enrollments
        WHERE student_id = NEW.student_id
          AND section_id = session_sec_id
          AND status = 'enrolled'
    ) INTO is_enrolled;

    IF NOT is_enrolled THEN
        RAISE EXCEPTION 'Cannot record attendance: Student is not actively enrolled in this section'
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_attendance_student_enrollment
BEFORE INSERT OR UPDATE OF student_id, session_id ON attendance_records
FOR EACH ROW
EXECUTE FUNCTION check_attendance_student_enrollment();

-- ----------------------------------------------------------------------
-- 08. ASSIGNMENTS & SUBMISSIONS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignments (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    due_date TIMESTAMPTZ NOT NULL,
    max_marks NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
    attachment_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_assignments_max_marks CHECK (max_marks > 0.00)
);

CREATE TRIGGER trg_assignments_updated_at
BEFORE UPDATE ON assignments
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS submissions (
    id BIGSERIAL PRIMARY KEY,
    assignment_id BIGINT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE ON UPDATE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    submitted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submission_text TEXT,
    attachment_url TEXT,
    marks_obtained NUMERIC(5, 2),
    feedback TEXT,
    graded_by BIGINT REFERENCES teachers(id) ON DELETE SET NULL ON UPDATE CASCADE,
    graded_at TIMESTAMPTZ,
    status VARCHAR(30) NOT NULL DEFAULT 'submitted',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_submissions_assignment_student UNIQUE (assignment_id, student_id),
    CONSTRAINT chk_submissions_marks_obtained CHECK (marks_obtained IS NULL OR marks_obtained >= 0.00),
    CONSTRAINT chk_submissions_status CHECK (status IN ('submitted', 'late', 'graded', 'resubmitted'))
);

CREATE TRIGGER trg_submissions_updated_at
BEFORE UPDATE ON submissions
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE FUNCTION validate_submission_marks()
RETURNS TRIGGER AS $$
DECLARE
    limit_marks NUMERIC(5, 2);
BEGIN
    IF NEW.marks_obtained IS NOT NULL THEN
        SELECT max_marks INTO limit_marks
        FROM assignments
        WHERE id = NEW.assignment_id;

        IF NEW.marks_obtained > limit_marks THEN
            RAISE EXCEPTION 'marks_obtained (%) cannot exceed assignment max_marks (%)',
                NEW.marks_obtained, limit_marks
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_submission_marks
BEFORE INSERT OR UPDATE OF marks_obtained, assignment_id ON submissions
FOR EACH ROW
EXECUTE FUNCTION validate_submission_marks();

-- ----------------------------------------------------------------------
-- 09. QUESTIONS, EXAMS & RESULTS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS questions (
    id BIGSERIAL PRIMARY KEY,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE ON UPDATE CASCADE,
    creator_id BIGINT REFERENCES teachers(id) ON DELETE SET NULL ON UPDATE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(30) NOT NULL DEFAULT 'mcq',
    bloom_taxonomy_level VARCHAR(30) NOT NULL DEFAULT 'Remember',
    difficulty VARCHAR(20) NOT NULL DEFAULT 'medium',
    options JSONB,
    correct_answer TEXT,
    explanation TEXT,
    is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
    approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_questions_type CHECK (question_type IN ('mcq', 'short_answer', 'essay', 'true_false', 'code')),
    CONSTRAINT chk_questions_bloom CHECK (bloom_taxonomy_level IN ('Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create')),
    CONSTRAINT chk_questions_difficulty CHECK (difficulty IN ('easy', 'medium', 'hard')),
    CONSTRAINT chk_questions_approval CHECK (approval_status IN ('draft', 'pending_review', 'approved', 'rejected'))
);

CREATE TRIGGER trg_questions_updated_at
BEFORE UPDATE ON questions
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS exams (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    exam_type VARCHAR(30) NOT NULL,
    title VARCHAR(150) NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room_id BIGINT REFERENCES rooms(id) ON DELETE SET NULL ON UPDATE CASCADE,
    total_marks NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
    weightage_percent NUMERIC(5, 2) NOT NULL DEFAULT 20.00,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_exams_type CHECK (exam_type IN ('midterm', 'final', 'quiz', 'lab_exam')),
    CONSTRAINT chk_exams_times CHECK (end_time > start_time),
    CONSTRAINT chk_exams_total_marks CHECK (total_marks > 0.00),
    CONSTRAINT chk_exams_weightage CHECK (weightage_percent >= 0.00 AND weightage_percent <= 100.00)
);

CREATE TRIGGER trg_exams_updated_at
BEFORE UPDATE ON exams
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS results (
    id BIGSERIAL PRIMARY KEY,
    exam_id BIGINT NOT NULL REFERENCES exams(id) ON DELETE CASCADE ON UPDATE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    marks_obtained NUMERIC(5, 2) NOT NULL,
    grade_letter VARCHAR(5),
    remarks VARCHAR(255),
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_results_exam_student UNIQUE (exam_id, student_id),
    CONSTRAINT chk_results_marks_positive CHECK (marks_obtained >= 0.00),
    CONSTRAINT chk_results_grade_letter CHECK (
        grade_letter IS NULL OR grade_letter IN ('A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F')
    )
);

CREATE TRIGGER trg_results_updated_at
BEFORE UPDATE ON results
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE FUNCTION validate_exam_marks_limit()
RETURNS TRIGGER AS $$
DECLARE
    max_exam_marks NUMERIC(5, 2);
BEGIN
    SELECT total_marks INTO max_exam_marks
    FROM exams
    WHERE id = NEW.exam_id;

    IF NEW.marks_obtained > max_exam_marks THEN
        RAISE EXCEPTION 'marks_obtained (%) cannot exceed exam total_marks (%)',
            NEW.marks_obtained, max_exam_marks
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_exam_marks_limit
BEFORE INSERT OR UPDATE OF marks_obtained, exam_id ON results
FOR EACH ROW
EXECUTE FUNCTION validate_exam_marks_limit();

-- ----------------------------------------------------------------------
-- 10. TIMETABLE SLOTS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS timetable_slots (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    room_id BIGINT NOT NULL REFERENCES rooms(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    day_of_week VARCHAR(20) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_timetable_times CHECK (end_time > start_time),
    CONSTRAINT chk_timetable_day CHECK (day_of_week IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')),
    CONSTRAINT uq_timetable_room_time UNIQUE (room_id, day_of_week, start_time)
);

CREATE TRIGGER trg_timetable_slots_updated_at
BEFORE UPDATE ON timetable_slots
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE OR REPLACE FUNCTION check_timetable_collisions()
RETURNS TRIGGER AS $$
DECLARE
    target_teacher_id BIGINT;
    room_collision_count INT;
    teacher_collision_count INT;
BEGIN
    SELECT COUNT(*) INTO room_collision_count
    FROM timetable_slots
    WHERE room_id = NEW.room_id
      AND day_of_week = NEW.day_of_week
      AND id <> COALESCE(NEW.id, 0)
      AND (start_time < NEW.end_time AND end_time > NEW.start_time);

    IF room_collision_count > 0 THEN
        RAISE EXCEPTION 'Room collision detected: Room is already booked during this time interval on %',
            NEW.day_of_week
            USING ERRCODE = 'check_violation';
    END IF;

    SELECT teacher_id INTO target_teacher_id
    FROM sections
    WHERE id = NEW.section_id;

    IF target_teacher_id IS NOT NULL THEN
        SELECT COUNT(*) INTO teacher_collision_count
        FROM timetable_slots ts
        JOIN sections s ON ts.section_id = s.id
        WHERE s.teacher_id = target_teacher_id
          AND ts.day_of_week = NEW.day_of_week
          AND ts.id <> COALESCE(NEW.id, 0)
          AND (ts.start_time < NEW.end_time AND ts.end_time > NEW.start_time);

        IF teacher_collision_count > 0 THEN
            RAISE EXCEPTION 'Instructor collision detected: Assigned teacher is already scheduled for another lecture during this time interval on %',
                NEW.day_of_week
                USING ERRCODE = 'check_violation';
        END IF;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_timetable_collisions
BEFORE INSERT OR UPDATE OF room_id, section_id, day_of_week, start_time, end_time ON timetable_slots
FOR EACH ROW
EXECUTE FUNCTION check_timetable_collisions();

-- ----------------------------------------------------------------------
-- 11. COMPLAINTS & GRIEVANCE HISTORY
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS complaints (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE,
    category VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
    status VARCHAR(30) NOT NULL DEFAULT 'open',
    assigned_to BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    resolution_notes TEXT,
    ai_predicted_category VARCHAR(50),
    ai_urgency_score NUMERIC(3, 2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_complaints_category CHECK (
        category IN ('academic', 'facilities', 'administrative', 'harassment', 'examination', 'library', 'other')
    ),
    CONSTRAINT chk_complaints_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    CONSTRAINT chk_complaints_status CHECK (status IN ('open', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected')),
    CONSTRAINT chk_complaints_ai_urgency CHECK (ai_urgency_score IS NULL OR (ai_urgency_score >= 0.00 AND ai_urgency_score <= 1.00))
);

CREATE TRIGGER trg_complaints_updated_at
BEFORE UPDATE ON complaints
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS complaint_status_history (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE ON UPDATE CASCADE,
    changed_by BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION log_complaint_status_transition()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO complaint_status_history (complaint_id, changed_by, old_status, new_status, comment)
        VALUES (NEW.id, NEW.assigned_to, NULL, NEW.status, 'Complaint initially submitted');
    ELSIF (TG_OP = 'UPDATE' AND OLD.status <> NEW.status) THEN
        INSERT INTO complaint_status_history (complaint_id, changed_by, old_status, new_status, comment)
        VALUES (NEW.id, NEW.assigned_to, OLD.status, NEW.status, NEW.resolution_notes);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_log_complaint_status
AFTER INSERT OR UPDATE OF status ON complaints
FOR EACH ROW
EXECUTE FUNCTION log_complaint_status_transition();

-- ----------------------------------------------------------------------
-- 12. ANNOUNCEMENTS & NOTIFICATIONS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    id BIGSERIAL PRIMARY KEY,
    author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    target_audience VARCHAR(30) NOT NULL DEFAULT 'all',
    target_id BIGINT,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'standard',
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    published_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_announcements_audience CHECK (
        target_audience IN ('all', 'students', 'teachers', 'department', 'program', 'section')
    ),
    CONSTRAINT chk_announcements_priority CHECK (priority IN ('low', 'standard', 'high', 'urgent')),
    CONSTRAINT chk_announcements_expiry CHECK (expires_at IS NULL OR expires_at > published_at)
);

CREATE TRIGGER trg_announcements_updated_at
BEFORE UPDATE ON announcements
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'system',
    reference_entity VARCHAR(50),
    reference_id BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_notifications_type CHECK (
        type IN ('system', 'attendance_warning', 'assignment_due', 'result_published', 'complaint_update', 'announcement')
    )
);

-- ----------------------------------------------------------------------
-- 13. AI CONVERSATIONS, MESSAGES & RISK ANALYTICS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_conversations (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    title VARCHAR(255) NOT NULL DEFAULT 'New Conversation',
    model_name VARCHAR(100) NOT NULL DEFAULT 'gpt-4o-mini',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_ai_conversations_updated_at
BEFORE UPDATE ON ai_conversations
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

CREATE TABLE IF NOT EXISTS ai_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE ON UPDATE CASCADE,
    sender_role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    sources JSONB,
    latency_ms INT,
    feedback_rating INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ai_messages_sender CHECK (sender_role IN ('user', 'assistant', 'system')),
    CONSTRAINT chk_ai_messages_feedback CHECK (feedback_rating IS NULL OR feedback_rating IN (1, -1))
);

CREATE TABLE IF NOT EXISTS ai_risk_assessments (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    attendance_rate NUMERIC(5, 2) NOT NULL,
    assessment_average NUMERIC(5, 2),
    risk_band VARCHAR(20) NOT NULL,
    risk_factors JSONB,
    is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_risk_attendance_rate CHECK (attendance_rate >= 0.00 AND attendance_rate <= 100.00),
    CONSTRAINT chk_risk_assessment_avg CHECK (assessment_average IS NULL OR (assessment_average >= 0.00 AND assessment_average <= 100.00)),
    CONSTRAINT chk_risk_band CHECK (risk_band IN ('low', 'moderate', 'high'))
);

-- ----------------------------------------------------------------------
-- 14. AUDIT LOGS
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------
-- 15. PERFORMANCE INDEXES
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);

CREATE INDEX IF NOT EXISTS idx_departments_faculty_id ON departments(faculty_id);
CREATE INDEX IF NOT EXISTS idx_programs_department_id ON programs(department_id);
CREATE INDEX IF NOT EXISTS idx_academic_sessions_active ON academic_sessions(is_active) WHERE is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_students_program_id ON students(program_id);
CREATE INDEX IF NOT EXISTS idx_students_roll_number ON students(roll_number);
CREATE INDEX IF NOT EXISTS idx_students_registration_no ON students(registration_no);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
CREATE INDEX IF NOT EXISTS idx_teachers_department_id ON teachers(department_id);
CREATE INDEX IF NOT EXISTS idx_teachers_employee_id ON teachers(employee_id);

CREATE INDEX IF NOT EXISTS idx_rooms_building_type ON rooms(building, room_type);
CREATE INDEX IF NOT EXISTS idx_courses_department_id ON courses(department_id);
CREATE INDEX IF NOT EXISTS idx_courses_code ON courses(course_code);
CREATE INDEX IF NOT EXISTS idx_sections_course_id ON sections(course_id);
CREATE INDEX IF NOT EXISTS idx_sections_session_id ON sections(session_id);
CREATE INDEX IF NOT EXISTS idx_sections_teacher_id ON sections(teacher_id);
CREATE INDEX IF NOT EXISTS idx_course_prereq_course ON course_prerequisites(course_id);
CREATE INDEX IF NOT EXISTS idx_course_prereq_target ON course_prerequisites(prerequisite_course_id);

CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_section_id ON enrollments(section_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments(status);

CREATE INDEX IF NOT EXISTS idx_attendance_sessions_section_date ON attendance_sessions(section_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_teacher_id ON attendance_sessions(teacher_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_session_id ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_student_status ON attendance_records(student_id, status);

CREATE INDEX IF NOT EXISTS idx_assignments_section_id ON assignments(section_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student_id ON submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_questions_course_difficulty ON questions(course_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_approval ON questions(approval_status);
CREATE INDEX IF NOT EXISTS idx_exams_section_date ON exams(section_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_results_exam_id ON results(exam_id);
CREATE INDEX IF NOT EXISTS idx_results_student_id ON results(student_id);

CREATE INDEX IF NOT EXISTS idx_timetable_section ON timetable_slots(section_id);
CREATE INDEX IF NOT EXISTS idx_timetable_room_day_time ON timetable_slots(room_id, day_of_week, start_time, end_time);

CREATE INDEX IF NOT EXISTS idx_complaints_student_id ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_department_id ON complaints(department_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status_priority ON complaints(status, priority);
CREATE INDEX IF NOT EXISTS idx_complaint_history_complaint_id ON complaint_status_history(complaint_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_announcements_audience ON announcements(target_audience, target_id, is_published);
CREATE INDEX IF NOT EXISTS idx_announcements_published_at ON announcements(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON ai_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_ai_risk_student_section ON ai_risk_assessments(student_id, section_id);
CREATE INDEX IF NOT EXISTS idx_ai_risk_flagged ON ai_risk_assessments(risk_band) WHERE is_flagged = TRUE;

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_name, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

COMMIT;
