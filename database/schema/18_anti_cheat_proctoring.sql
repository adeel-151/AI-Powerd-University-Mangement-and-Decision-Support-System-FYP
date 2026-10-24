-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 18_anti_cheat_proctoring.sql
-- Description: Real-time Online Proctoring, Anti-Cheat Anomaly Logging & Auto-Termination
-- ======================================================================

-- 1. Update assessment_attempts status constraint to support 'terminated'
ALTER TABLE assessment_attempts DROP CONSTRAINT IF EXISTS chk_attempt_status;
ALTER TABLE assessment_attempts ADD CONSTRAINT chk_attempt_status 
    CHECK (status IN ('in_progress', 'submitted', 'timed_out', 'graded', 'terminated'));

-- 2. Add Anti-Cheat summary telemetry columns to assessment_attempts
ALTER TABLE assessment_attempts 
    ADD COLUMN IF NOT EXISTS violation_count INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS termination_reason TEXT,
    ADD COLUMN IF NOT EXISTS proctoring_log JSONB DEFAULT '[]'::jsonb;

-- 3. Create assessment_violations forensic table
CREATE TABLE IF NOT EXISTS assessment_violations (
    id BIGSERIAL PRIMARY KEY,
    attempt_id BIGINT NOT NULL REFERENCES assessment_attempts(id) ON DELETE CASCADE ON UPDATE CASCADE,
    assessment_id BIGINT NOT NULL REFERENCES assessments(id) ON DELETE CASCADE ON UPDATE CASCADE,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    violation_type VARCHAR(50) NOT NULL,
    violation_number INT NOT NULL,
    details TEXT,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_violation_type CHECK (
        violation_type IN (
            'tab_switch',
            'window_blur',
            'copy_attempt',
            'paste_attempt',
            'context_menu',
            'devtools_attempt',
            'shortcut_violation',
            'fullscreen_exit',
            'abnormal_activity'
        )
    )
);

CREATE INDEX IF NOT EXISTS idx_assessment_violations_attempt ON assessment_violations(attempt_id);
CREATE INDEX IF NOT EXISTS idx_assessment_violations_assessment ON assessment_violations(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_violations_student ON assessment_violations(student_id);
