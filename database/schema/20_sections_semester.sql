-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 20_sections_semester.sql
-- Description: Adds semester column to sections table with indexes and syncs with courses
-- ======================================================================

ALTER TABLE sections 
ADD COLUMN IF NOT EXISTS semester INT NOT NULL DEFAULT 1 
CONSTRAINT chk_sections_semester CHECK (semester BETWEEN 1 AND 12);

CREATE INDEX IF NOT EXISTS idx_sections_dept_semester ON sections(course_id, semester);
CREATE INDEX IF NOT EXISTS idx_sections_semester ON sections(semester);
CREATE INDEX IF NOT EXISTS idx_sections_session_semester ON sections(session_id, semester);

-- Backfill existing sections from course semester
UPDATE sections s
SET semester = c.semester
FROM courses c
WHERE s.course_id = c.id;
