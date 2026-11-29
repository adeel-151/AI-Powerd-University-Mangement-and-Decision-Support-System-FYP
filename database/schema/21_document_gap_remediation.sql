-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Migration 21
-- Description: Document Gap Remediation (Password Reset, Session Tracking,
--              2FA Challenges, Configurable Settings/Flags, Complaint Evidence
--              & Feedback, Timetable Approvals, AI Usage Observability)
-- ======================================================================

-- 1. One-time time-limited password reset tokens (Sec. 6.1, 12.2)
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user ON password_reset_tokens(user_id);

-- 2. Server-side refresh token sessions for real invalidation & device list (Sec. 6.1, 12.2)
CREATE TABLE IF NOT EXISTS user_sessions (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    token_hash VARCHAR(128) NOT NULL UNIQUE,
    ip_address VARCHAR(45),
    user_agent TEXT,
    device_label VARCHAR(150),
    is_revoked BOOLEAN NOT NULL DEFAULT FALSE,
    revoked_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ NOT NULL,
    last_active_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, is_revoked);

-- 3. Two-factor OTP login challenges (Sec. 12.2)
CREATE TABLE IF NOT EXISTS two_factor_challenges (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    challenge_token VARCHAR(128) NOT NULL UNIQUE,
    code_hash VARCHAR(128) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Persisted system settings & feature flags (Sec. 5.4, 6.5, 6.6, 11.2)
CREATE TABLE IF NOT EXISTS system_settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_by VARCHAR(150),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO system_settings (key, value, description, updated_by) VALUES
(
    'attendance_threshold',
    '{"minimumPercentage": 75, "criticalPercentage": 65, "minimumSessionsForWarning": 2}'::jsonb,
    'Configurable statutory attendance eligibility and warning thresholds',
    'system'
),
(
    'grading_scale',
    '{"passingPercentage": 50, "scale": [{"grade": "A+", "minPct": 90, "gp": 4.0}, {"grade": "A", "minPct": 85, "gp": 4.0}, {"grade": "A-", "minPct": 80, "gp": 3.67}, {"grade": "B+", "minPct": 75, "gp": 3.33}, {"grade": "B", "minPct": 70, "gp": 3.0}, {"grade": "B-", "minPct": 65, "gp": 2.67}, {"grade": "C+", "minPct": 60, "gp": 2.33}, {"grade": "C", "minPct": 55, "gp": 2.0}, {"grade": "D", "minPct": 50, "gp": 1.0}, {"grade": "F", "minPct": 0, "gp": 0.0}]}'::jsonb,
    'Configurable institutional grading boundaries and GPA scale',
    'system'
),
(
    'feature_flags',
    '{}'::jsonb,
    'Runtime-persisted feature flag overrides',
    'system'
)
ON CONFLICT (key) DO NOTHING;

-- 5. Complaint location, evidence attachment & requester feedback (Sec. 6.8)
ALTER TABLE complaints
    ADD COLUMN IF NOT EXISTS location VARCHAR(150),
    ADD COLUMN IF NOT EXISTS evidence_url TEXT,
    ADD COLUMN IF NOT EXISTS feedback_rating SMALLINT,
    ADD COLUMN IF NOT EXISTS feedback_comment TEXT,
    ADD COLUMN IF NOT EXISTS feedback_submitted_at TIMESTAMPTZ;

ALTER TABLE complaints DROP CONSTRAINT IF EXISTS chk_complaints_feedback_rating;
ALTER TABLE complaints ADD CONSTRAINT chk_complaints_feedback_rating
    CHECK (feedback_rating IS NULL OR (feedback_rating >= 1 AND feedback_rating <= 5));

-- 6. Timetable approval workflow (Sec. 6.7, 7.1, 12.5, 17.2)
ALTER TABLE timetable_slots
    ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) NOT NULL DEFAULT 'approved',
    ADD COLUMN IF NOT EXISTS approved_by BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

ALTER TABLE timetable_slots DROP CONSTRAINT IF EXISTS chk_timetable_approval_status;
ALTER TABLE timetable_slots ADD CONSTRAINT chk_timetable_approval_status
    CHECK (approval_status IN ('draft', 'approved', 'rejected'));

-- 7. AI Usage, Token, Cost & Fallback Telemetry (Sec. 12.5, 14.5)
CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    feature VARCHAR(80) NOT NULL,
    provider VARCHAR(60) NOT NULL DEFAULT 'deterministic',
    model_name VARCHAR(80),
    latency_ms INT DEFAULT 0,
    estimated_tokens INT DEFAULT 0,
    estimated_cost_usd NUMERIC(10, 6) DEFAULT 0,
    used_fallback BOOLEAN NOT NULL DEFAULT FALSE,
    success BOOLEAN NOT NULL DEFAULT TRUE,
    decision_status VARCHAR(40),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_feature ON ai_usage_logs(feature, created_at DESC);
