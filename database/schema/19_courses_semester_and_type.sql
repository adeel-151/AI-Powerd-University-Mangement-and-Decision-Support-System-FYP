-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 19_courses_semester_and_type.sql
-- Description: Adds semester and course_type columns to courses table with indexes
-- ======================================================================

ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS semester INT NOT NULL DEFAULT 1 
CONSTRAINT chk_courses_semester CHECK (semester BETWEEN 1 AND 12);

ALTER TABLE courses 
ADD COLUMN IF NOT EXISTS course_type VARCHAR(50) NOT NULL DEFAULT 'Core' 
CONSTRAINT chk_courses_type CHECK (course_type IN ('Core', 'Elective', 'General', 'Lab', 'Project'));

CREATE INDEX IF NOT EXISTS idx_courses_dept_semester ON courses(department_id, semester);
CREATE INDEX IF NOT EXISTS idx_courses_semester ON courses(semester);
