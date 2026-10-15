-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 09_questions_exams_results.sql
-- Description: Question bank, examination schedules, and student results
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: questions
-- Question bank categorized by course, Bloom's taxonomy, and AI draft state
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

-- ----------------------------------------------------------------------
-- Table: exams
-- Scheduled examination events (midterm, final, lab exams)
-- ----------------------------------------------------------------------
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

-- ----------------------------------------------------------------------
-- Table: results
-- Individual student exam grades and score entries
-- ----------------------------------------------------------------------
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

-- ----------------------------------------------------------------------
-- Integrity Trigger: validate_exam_marks_limit()
-- Guarantees that marks_obtained cannot exceed exam total_marks
-- ----------------------------------------------------------------------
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
