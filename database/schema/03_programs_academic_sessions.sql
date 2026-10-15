-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 03_programs_academic_sessions.sql
-- Description: Degree programs and academic session management
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: programs
-- Degree programs offered by academic departments (e.g. BSCS, MSSE)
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

-- ----------------------------------------------------------------------
-- Table: academic_sessions
-- Semesters and terms (e.g. Fall 2026, Spring 2027)
-- ----------------------------------------------------------------------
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
