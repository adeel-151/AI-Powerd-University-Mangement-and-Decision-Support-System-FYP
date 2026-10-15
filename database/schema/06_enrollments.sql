-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 06_enrollments.sql
-- Description: Student course registrations and final grading records
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: enrollments
-- Associates students with specific course sections for a semester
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

-- ----------------------------------------------------------------------
-- Integrity Trigger: prevent_duplicate_course_session_enrollment()
-- Enforces FR-ENROLL-02: A student cannot enroll in multiple sections of the
-- same course during the same academic session.
-- ----------------------------------------------------------------------
CREATE OR REPLACE FUNCTION check_duplicate_course_session_enrollment()
RETURNS TRIGGER AS $$
DECLARE
    target_course_id BIGINT;
    target_session_id BIGINT;
    existing_count INT;
BEGIN
    -- Only check for active enrollments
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
