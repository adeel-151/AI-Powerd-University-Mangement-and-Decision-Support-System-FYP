-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 05_courses_sections_rooms.sql
-- Description: Physical facilities, course catalog, prerequisites, and sections
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: rooms
-- Campus physical facilities inventory (lecture halls, labs, seminar rooms)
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

-- ----------------------------------------------------------------------
-- Table: courses
-- Academic course catalog belonging to departments
-- ----------------------------------------------------------------------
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

-- ----------------------------------------------------------------------
-- Table: course_prerequisites (Self-referential M:N)
-- Strict prerequisites required before registering for advanced courses
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS course_prerequisites (
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE ON UPDATE CASCADE,
    prerequisite_course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (course_id, prerequisite_course_id),
    CONSTRAINT chk_no_self_prerequisite CHECK (course_id <> prerequisite_course_id)
);

-- ----------------------------------------------------------------------
-- Table: sections
-- Specific semester-based course offerings
-- ----------------------------------------------------------------------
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
