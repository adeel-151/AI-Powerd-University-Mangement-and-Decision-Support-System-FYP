-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 12_announcements_notifications.sql
-- Description: Targeted institutional broadcasts and user alert notifications
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: announcements
-- Broadcast communications targeted by role, department, or section
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS announcements (
    id BIGSERIAL PRIMARY KEY,
    author_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    target_audience VARCHAR(30) NOT NULL DEFAULT 'all',
    target_id BIGINT,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'standard',
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    published_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_announcements_audience CHECK (
        target_audience IN ('all', 'students', 'teachers', 'department', 'program', 'section')
    ),
    CONSTRAINT chk_announcements_priority CHECK (priority IN ('low', 'standard', 'high', 'urgent')),
    CONSTRAINT chk_announcements_expiry CHECK (expires_at IS NULL OR expires_at > published_at)
);

CREATE TRIGGER trg_announcements_updated_at
BEFORE UPDATE ON announcements
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Table: notifications
-- User-targeted in-app notifications and WebSocket alert payload records
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'system',
    reference_entity VARCHAR(50),
    reference_id BIGINT,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_notifications_type CHECK (
        type IN ('system', 'attendance_warning', 'assignment_due', 'result_published', 'complaint_update', 'announcement')
    )
);
