-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 08_assignments_submissions.sql
-- Description: Course assignments and student work submissions
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: assignments
-- Academic coursework tasks posted by instructors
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

-- ----------------------------------------------------------------------
-- Table: submissions
-- Student assignment submissions, evaluations, and instructor feedback
-- ----------------------------------------------------------------------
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

-- ----------------------------------------------------------------------
-- Integrity Trigger: validate_submission_score_bound()
-- Ensures marks_obtained cannot exceed the assignment max_marks
-- ----------------------------------------------------------------------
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
