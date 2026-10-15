-- ======================================================================
-- UNISMART AI — Database Seed Fixture
-- File: 004_demo_users.sql
-- Description: Standard demo accounts for Super Admin, Dept Admin, Teachers, and Students
-- Note: Default password for all demo accounts is: Password123!
-- ======================================================================

BEGIN;

-- 1. Create Core Users
INSERT INTO users (email, password_hash, first_name, last_name, phone_number, is_active) VALUES
-- Super Admin
('admin@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'System', 'Administrator', '+92-300-1112233', TRUE),

-- Department Admin
('cs.admin@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'Zubair', 'Farooq', '+92-300-2223344', TRUE),

-- Teachers
('dr.tariq@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'Tariq', 'Mahmood', '+92-300-3334455', TRUE),
('dr.ayesha@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'Ayesha', 'Khan', '+92-300-4445566', TRUE),

-- Students
('adeel.student@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'Adeel', 'Ahmad', '+92-300-5556677', TRUE),
('fatima.student@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'Fatima', 'Zahra', '+92-300-6667788', TRUE),
('bilal.student@unismart.edu', crypt('Password123!', gen_salt('bf', 10)), 'Bilal', 'Hassan', '+92-300-7778899', TRUE)
ON CONFLICT (email) DO NOTHING;

-- 2. Assign Security Roles (user_roles)
INSERT INTO user_roles (user_id, role_id) VALUES
((SELECT id FROM users WHERE email = 'admin@unismart.edu'), (SELECT id FROM roles WHERE name = 'super_admin')),
((SELECT id FROM users WHERE email = 'cs.admin@unismart.edu'), (SELECT id FROM roles WHERE name = 'department_admin')),
((SELECT id FROM users WHERE email = 'dr.tariq@unismart.edu'), (SELECT id FROM roles WHERE name = 'teacher')),
((SELECT id FROM users WHERE email = 'dr.ayesha@unismart.edu'), (SELECT id FROM roles WHERE name = 'teacher')),
((SELECT id FROM users WHERE email = 'adeel.student@unismart.edu'), (SELECT id FROM roles WHERE name = 'student')),
((SELECT id FROM users WHERE email = 'fatima.student@unismart.edu'), (SELECT id FROM roles WHERE name = 'student')),
((SELECT id FROM users WHERE email = 'bilal.student@unismart.edu'), (SELECT id FROM roles WHERE name = 'student'))
ON CONFLICT DO NOTHING;

-- 3. Create Teacher Profiles
INSERT INTO teachers (user_id, employee_id, department_id, designation, qualification, specialization, joining_date, status) VALUES
((SELECT id FROM users WHERE email = 'dr.tariq@unismart.edu'), 'EMP-CS-101',
 (SELECT id FROM departments WHERE code = 'CS'), 'Professor', 'Ph.D. in Computer Science', 'Data Engineering & Distributed Systems', '2018-08-15', 'active'),
((SELECT id FROM users WHERE email = 'dr.ayesha@unismart.edu'), 'EMP-CS-102',
 (SELECT id FROM departments WHERE code = 'CS'), 'Associate Professor', 'Ph.D. in Artificial Intelligence', 'Machine Learning & Knowledge Graphs', '2020-01-10', 'active')
ON CONFLICT (user_id) DO NOTHING;

-- 4. Create Student Profiles
INSERT INTO students (user_id, roll_number, registration_no, program_id, current_semester, cgpa, admission_date, status) VALUES
((SELECT id FROM users WHERE email = 'adeel.student@unismart.edu'), 'BSCS-F22-001', 'REG-2022-CS-001',
 (SELECT id FROM programs WHERE code = 'BSCS'), 5, 3.75, '2022-09-01', 'active'),
((SELECT id FROM users WHERE email = 'fatima.student@unismart.edu'), 'BSCS-F22-002', 'REG-2022-CS-002',
 (SELECT id FROM programs WHERE code = 'BSCS'), 5, 3.82, '2022-09-01', 'active'),
((SELECT id FROM users WHERE email = 'bilal.student@unismart.edu'), 'BSCS-F22-003', 'REG-2022-CS-003',
 (SELECT id FROM programs WHERE code = 'BSCS'), 5, 2.65, '2022-09-01', 'active')
ON CONFLICT (user_id) DO NOTHING;

COMMIT;
