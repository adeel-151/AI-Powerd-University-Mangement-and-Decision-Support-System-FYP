-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 04_students_teachers.sql
-- Description: Student and Faculty academic profile extensions
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: students
-- Student profiles mapped 1:1 with authenticated users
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

-- ----------------------------------------------------------------------
-- Table: teachers
-- Faculty profiles mapped 1:1 with authenticated users
-- ----------------------------------------------------------------------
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
