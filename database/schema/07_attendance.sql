-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 07_attendance.sql
-- Description: Lecture roll call sessions and student attendance records
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: attendance_sessions
-- Individual lecture or laboratory class roll call event
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS attendance_sessions (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    room_id BIGINT REFERENCES rooms(id) ON DELETE SET NULL ON UPDATE CASCADE,
    session_date DATE NOT NULL DEFAULT CURRENT_DATE,
    slot_number INT NOT NULL DEFAULT 1,
    topic_covered VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'submitted',
    amendment_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_attendance_session_slot UNIQUE (section_id, session_date, slot_number),
    CONSTRAINT chk_attendance_slot_number CHECK (slot_number BETWEEN 1 AND 12),
    CONSTRAINT chk_attendance_session_status CHECK (status IN ('draft', 'submitted', 'amended'))
);

CREATE TRIGGER trg_attendance_sessions_updated_at
BEFORE UPDATE ON attendance_sessions
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Table: attendance_records
-- Status of each student in a given attendance session
-- ----------------------------------------------------------------------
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

-- ----------------------------------------------------------------------
-- Integrity Trigger: check_student_section_membership()
-- Guarantees that attendance can only be recorded for students enrolled
-- in the section corresponding to the attendance session.
-- ----------------------------------------------------------------------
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
