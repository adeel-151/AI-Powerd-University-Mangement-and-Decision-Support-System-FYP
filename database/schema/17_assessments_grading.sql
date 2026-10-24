-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 17_assessments_grading.sql
-- Description: AI-Powered Online Quizzes, Assessments, Auto-Grading & Gradebook
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: assessments
-- Quizzes, Assignments, and Course Assessments with academic constraints
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessments (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    course_id BIGINT NOT NULL REFERENCES courses(id) ON DELETE CASCADE ON UPDATE CASCADE,
    teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    topic VARCHAR(255),
    assessment_type VARCHAR(30) NOT NULL DEFAULT 'quiz',
    total_marks NUMERIC(6, 2) NOT NULL DEFAULT 10.00,
    duration_minutes INT DEFAULT 15,
    start_time TIMESTAMPTZ,
    due_date TIMESTAMPTZ NOT NULL,
    allowed_attempts INT NOT NULL DEFAULT 1,
    shuffle_questions BOOLEAN NOT NULL DEFAULT TRUE,
    shuffle_options BOOLEAN NOT NULL DEFAULT TRUE,
    result_visibility VARCHAR(30) NOT NULL DEFAULT 'after_deadline',
    allow_late_submissions BOOLEAN NOT NULL DEFAULT FALSE,
    late_penalty_percent NUMERIC(5, 2) DEFAULT 0.00,
    language VARCHAR(30) NOT NULL DEFAULT 'english',
    rubric JSONB,
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_assessment_type CHECK (assessment_type IN ('quiz', 'assignment', 'midterm', 'final')),
    CONSTRAINT chk_assessment_status CHECK (status IN ('draft', 'published', 'scheduled', 'closed', 'archived')),
    CONSTRAINT chk_result_visibility CHECK (result_visibility IN ('immediate', 'after_deadline', 'manual')),
    CONSTRAINT chk_assessment_total_marks CHECK (total_marks > 0.00)
);

CREATE TRIGGER trg_assessments_updated_at
BEFORE UPDATE ON assessments
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Table: assessment_questions
-- Ordered items linked to assessments with verified answer keys
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessment_questions (
    id BIGSERIAL PRIMARY KEY,
    assessment_id BIGINT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE ON UPDATE CASCADE,
    question_id BIGINT REFERENCES questions(id) ON DELETE SET NULL ON UPDATE CASCADE,
    question_text TEXT NOT NULL,
    question_type VARCHAR(30) NOT NULL DEFAULT 'mcq',
    options JSONB,
    correct_answer TEXT NOT NULL,
    explanation TEXT,
    marks NUMERIC(5, 2) NOT NULL DEFAULT 1.00,
    question_order INT NOT NULL DEFAULT 1,
    topic VARCHAR(150),
    difficulty VARCHAR(20) DEFAULT 'medium',
    bloom_level VARCHAR(30) DEFAULT 'Understand',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_assessment_q_type CHECK (question_type IN ('mcq', 'short_answer', 'essay', 'true_false', 'code')),
    CONSTRAINT chk_assessment_q_marks CHECK (marks > 0.00)
);

-- ----------------------------------------------------------------------
-- Table: assessment_attempts
-- Student online test attempts with server-side timer enforcement
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assessment_attempts (
    id BIGSERIAL PRIMARY KEY,
    assessment_id BIGINT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE ON UPDATE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    attempt_number INT NOT NULL DEFAULT 1,
    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    submitted_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    time_spent_seconds INT DEFAULT 0,
    score_obtained NUMERIC(6, 2) DEFAULT 0.00,
    total_marks NUMERIC(6, 2) NOT NULL,
    percentage NUMERIC(5, 2) DEFAULT 0.00,
    correct_answers_count INT DEFAULT 0,
    incorrect_answers_count INT DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'in_progress',
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_assessment_attempt_student UNIQUE (assessment_id, student_id, attempt_number),
    CONSTRAINT chk_attempt_status CHECK (status IN ('in_progress', 'submitted', 'timed_out', 'graded'))
);

CREATE TRIGGER trg_assessment_attempts_updated_at
BEFORE UPDATE ON assessment_attempts
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Table: student_answers
-- Itemized responses and automatic MCQ evaluation records
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS student_answers (
    id BIGSERIAL PRIMARY KEY,
    attempt_id BIGINT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE ON UPDATE CASCADE,
    assessment_question_id BIGINT NOT NULL REFERENCES assessment_questions(id) ON DELETE CASCADE ON UPDATE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    selected_option TEXT,
    text_response TEXT,
    is_correct BOOLEAN DEFAULT FALSE,
    marks_awarded NUMERIC(5, 2) DEFAULT 0.00,
    feedback TEXT,
    graded_by BIGINT REFERENCES teachers(id) ON DELETE SET NULL ON UPDATE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_answer_attempt_question UNIQUE (attempt_id, assessment_question_id)
);

-- ----------------------------------------------------------------------
-- Table: gradebook_weights
-- Section-level course grade weighting and HEC criteria
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS gradebook_weights (
    id BIGSERIAL PRIMARY KEY,
    section_id BIGINT NOT NULL UNIQUE REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    quizzes_weight NUMERIC(5, 2) NOT NULL DEFAULT 15.00,
    assignments_weight NUMERIC(5, 2) NOT NULL DEFAULT 20.00,
    midterm_weight NUMERIC(5, 2) NOT NULL DEFAULT 25.00,
    final_weight NUMERIC(5, 2) NOT NULL DEFAULT 40.00,
    passing_marks_percent NUMERIC(5, 2) NOT NULL DEFAULT 50.00,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_gradebook_weights_updated_at
BEFORE UPDATE ON gradebook_weights
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- High-Performance Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_assessments_section_status ON assessments(section_id, status);
CREATE INDEX IF NOT EXISTS idx_assessments_teacher ON assessments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assessments_course ON assessments(course_id);
CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment ON assessment_questions(assessment_id, question_order);
CREATE INDEX IF NOT EXISTS idx_assessment_attempts_lookup ON assessment_attempts(assessment_id, student_id, status);
CREATE INDEX IF NOT EXISTS idx_student_answers_attempt ON student_answers(attempt_id);
