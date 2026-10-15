-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 11_complaints_status_history.sql
-- Description: Student grievance tracking and automated status transition audit
-- ======================================================================

-- ----------------------------------------------------------------------
-- Table: complaints
-- Student grievances, AI routing assistance, and resolution tracking
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS complaints (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE ON UPDATE CASCADE,
    department_id BIGINT REFERENCES departments(id) ON DELETE SET NULL ON UPDATE CASCADE,
    category VARCHAR(50) NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'medium',
    status VARCHAR(30) NOT NULL DEFAULT 'open',
    assigned_to BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    resolution_notes TEXT,
    ai_predicted_category VARCHAR(50),
    ai_urgency_score NUMERIC(3, 2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_complaints_category CHECK (
        category IN ('academic', 'facilities', 'administrative', 'harassment', 'examination', 'library', 'other')
    ),
    CONSTRAINT chk_complaints_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    CONSTRAINT chk_complaints_status CHECK (status IN ('open', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected')),
    CONSTRAINT chk_complaints_ai_urgency CHECK (ai_urgency_score IS NULL OR (ai_urgency_score >= 0.00 AND ai_urgency_score <= 1.00))
);

CREATE TRIGGER trg_complaints_updated_at
BEFORE UPDATE ON complaints
FOR EACH ROW
EXECUTE FUNCTION update_timestamp();

-- ----------------------------------------------------------------------
-- Table: complaint_status_history
-- Immutable audit log recording every lifecycle transition of a grievance
-- ----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS complaint_status_history (
    id BIGSERIAL PRIMARY KEY,
    complaint_id BIGINT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE ON UPDATE CASCADE,
    changed_by BIGINT REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
    old_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------
-- Trigger Function: log_complaint_status_transition()
-- Automatically creates an audit history entry when complaint status changes
-- ----------------------------------------------------------------------
CREATE OR REPLACE FUNCTION log_complaint_status_transition()
RETURNS TRIGGER AS $$
BEGIN
    IF (TG_OP = 'INSERT') THEN
        INSERT INTO complaint_status_history (complaint_id, changed_by, old_status, new_status, comment)
        VALUES (NEW.id, NEW.assigned_to, NULL, NEW.status, 'Complaint initially submitted');
    ELSIF (TG_OP = 'UPDATE' AND OLD.status <> NEW.status) THEN
        INSERT INTO complaint_status_history (complaint_id, changed_by, old_status, new_status, comment)
        VALUES (NEW.id, NEW.assigned_to, OLD.status, NEW.status, NEW.resolution_notes);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_log_complaint_status
AFTER INSERT OR UPDATE OF status ON complaints
FOR EACH ROW
EXECUTE FUNCTION log_complaint_status_transition();
