-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 14_audit_logs.sql
-- Description: Immutable security audit trail and compliance activity logging
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: audit_logs
-- Append-only audit trail capturing administrative modifications and critical events
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    action VARCHAR(100) NOT NULL,
    entity_name VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100),
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
