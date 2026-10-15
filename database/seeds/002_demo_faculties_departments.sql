-- ======================================================================
-- UNISMART AI — Database Seed Fixture
-- File: 002_demo_faculties_departments.sql
-- Description: Baseline academic hierarchy, programs, terms, and rooms
-- ======================================================================

BEGIN;

-- Faculties
INSERT INTO faculties (name, code, description) VALUES
('Faculty of Computing & Information Technology', 'FCIT', 'Center of excellence for computational sciences and software systems'),
('Faculty of Engineering & Applied Sciences', 'FEAS', 'Advanced engineering disciplines and emerging technologies'),
('Faculty of Management & Social Sciences', 'FMSS', 'Business leadership, commerce, and human organizational studies')
ON CONFLICT (code) DO NOTHING;

-- Departments
INSERT INTO departments (faculty_id, name, code, office_location, contact_email) VALUES
((SELECT id FROM faculties WHERE code = 'FCIT'), 'Department of Computer Science', 'CS', 'Block B, 2nd Floor', 'cs@unismart.edu'),
((SELECT id FROM faculties WHERE code = 'FCIT'), 'Department of Software Engineering', 'SE', 'Block B, 3rd Floor', 'se@unismart.edu'),
((SELECT id FROM faculties WHERE code = 'FEAS'), 'Department of Electrical Engineering', 'EE', 'Engineering Complex, 1st Floor', 'ee@unismart.edu'),
((SELECT id FROM faculties WHERE code = 'FMSS'), 'Department of Business Administration', 'BBA', 'Management Wing, Ground Floor', 'mgmt@unismart.edu')
ON CONFLICT (code) DO NOTHING;

-- Degree Programs
INSERT INTO programs (department_id, name, code, degree_level, total_semesters, total_credit_hours) VALUES
((SELECT id FROM departments WHERE code = 'CS'), 'Bachelor of Science in Computer Science', 'BSCS', 'Undergraduate', 8, 134),
((SELECT id FROM departments WHERE code = 'SE'), 'Bachelor of Science in Software Engineering', 'BSSE', 'Undergraduate', 8, 136),
((SELECT id FROM departments WHERE code = 'CS'), 'Master of Science in Computer Science', 'MSCS', 'Graduate', 4, 30),
((SELECT id FROM departments WHERE code = 'BBA'), 'Bachelor of Business Administration', 'BBA', 'Undergraduate', 8, 132)
ON CONFLICT (code) DO NOTHING;

-- Academic Sessions
INSERT INTO academic_sessions (name, code, start_date, end_date, is_active) VALUES
('Fall 2026', 'F26', '2026-09-01', '2027-01-31', TRUE),
('Spring 2027', 'SP27', '2027-02-15', '2027-06-30', FALSE)
ON CONFLICT (code) DO NOTHING;

-- Campus Facilities & Rooms
INSERT INTO rooms (building, room_number, floor, capacity, room_type) VALUES
('Computing Complex', 'Lab-101', 1, 40, 'lab'),
('Computing Complex', 'Lab-102', 1, 35, 'lab'),
('Academic Block A', 'LH-01', 2, 80, 'lecture_hall'),
('Academic Block A', 'LH-02', 2, 80, 'lecture_hall'),
('Academic Block B', 'CR-204', 2, 50, 'classroom'),
('Executive Tower', 'Auditorium', 1, 250, 'auditorium')
ON CONFLICT (building, room_number) DO NOTHING;

COMMIT;
