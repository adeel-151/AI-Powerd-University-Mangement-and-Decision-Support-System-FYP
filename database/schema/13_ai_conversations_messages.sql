-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 13_ai_conversations_messages.sql
-- Description: AI University Copilot conversations, messages, and student risk analytics
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: ai_conversations
-- Chat sessions established between authorized users and AI Copilot
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_conversations (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    title VARCHAR(255) NOT NULL DEFAULT 'New Conversation',
    model_name VARCHAR(100) NOT NULL DEFAULT 'gpt-4o-mini',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_ai_conversations_updated_at
BEFORE UPDATE ON ai_conversations
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Table: ai_messages
-- Individual user prompts and grounded assistant responses with RAG citations
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_messages (
    id BIGSERIAL PRIMARY KEY,
    conversation_id BIGINT NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE ON UPDATE CASCADE,
    sender_role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    sources JSONB,
    latency_ms INT,
    feedback_rating INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_ai_messages_sender CHECK (sender_role IN ('user', 'assistant', 'system')),
    CONSTRAINT chk_ai_messages_feedback CHECK (feedback_rating IS NULL OR feedback_rating IN (1, -1))
);

-- ----------------------------------------------------------------------
-- Table: ai_risk_assessments
-- Early-warning academic risk intelligence combining attendance and assessments
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_risk_assessments (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    section_id BIGINT NOT NULL REFERENCES sections(id) ON DELETE CASCADE ON UPDATE CASCADE,
    attendance_rate NUMERIC(5, 2) NOT NULL,
    assessment_average NUMERIC(5, 2),
    risk_band VARCHAR(20) NOT NULL,
    risk_factors JSONB,
    is_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_risk_attendance_rate CHECK (attendance_rate >= 0.00 AND attendance_rate <= 100.00),
    CONSTRAINT chk_risk_assessment_avg CHECK (assessment_average IS NULL OR (assessment_average >= 0.00 AND assessment_average <= 100.00)),
    CONSTRAINT chk_risk_band CHECK (risk_band IN ('low', 'moderate', 'high'))
);
