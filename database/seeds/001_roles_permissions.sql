-- ======================================================================
-- UNISMART AI — Database Seed Fixture
-- File: 001_roles_permissions.sql
-- Description: Core system roles and fine-grained permissions
-- ======================================================================

BEGIN;

-- Insert System Roles
INSERT INTO roles (name, display_name, description) VALUES
('super_admin', 'Super Administrator', 'Institutional governance, configuration, audit, and user provisioning'),
('department_admin', 'Department Administrator', 'Department operational management, course assignment, and timetabling'),
('teacher', 'Course Instructor', 'Course delivery, lecture attendance recording, assignments, and exam grading'),
('student', 'Student Member', 'Course enrollment viewing, attendance tracking, submission uploads, and grievances')
ON CONFLICT (name) DO NOTHING;

-- Insert Granular Permissions
INSERT INTO permissions (code, module, description) VALUES
-- Auth & Users
('users:create', 'auth', 'Create institutional user accounts'),
('users:read', 'auth', 'View user directory and profiles'),
('users:update', 'auth', 'Modify user profile data and statuses'),
('users:delete', 'auth', 'Deactivate or soft-delete user accounts'),
('roles:assign', 'auth', 'Assign or revoke security roles to users'),

-- Academics & Organization
('faculties:manage', 'academics', 'Create, update, and manage faculties and departments'),
('programs:manage', 'academics', 'Configure degree programs and credit requirements'),
('sessions:manage', 'academics', 'Create and activate academic semester sessions'),
('courses:manage', 'academics', 'Manage course catalog, descriptions, and prerequisites'),
('sections:manage', 'academics', 'Create sections, set capacities, and assign teachers'),
('rooms:manage', 'facilities', 'Manage campus rooms, capacities, and facilities'),

-- Enrollments
('enrollments:create', 'enrollment', 'Enroll students into course sections'),
('enrollments:read', 'enrollment', 'View course section enrollment rosters'),
('enrollments:update', 'enrollment', 'Modify enrollment statuses or drop courses'),

-- Attendance
('attendance:create', 'attendance', 'Schedule lecture attendance roll call sessions'),
('attendance:read', 'attendance', 'View student attendance percentages and session records'),
('attendance:update', 'attendance', 'Correct and modify attendance roll call statuses'),

-- Assessments & Exams
('assignments:create', 'assessments', 'Publish assignments and coursework tasks'),
('assignments:submit', 'assessments', 'Upload student coursework solutions'),
('assignments:grade', 'assessments', 'Score submissions and record instructor feedback'),
('questions:manage', 'assessments', 'Manage and approve items in the question bank'),
('exams:schedule', 'exams', 'Schedule midterm, final, and practical examinations'),
('results:record', 'exams', 'Enter and validate student examination marks'),
('results:publish', 'exams', 'Publish verified grades to student transcripts'),

-- Timetabling
('timetable:manage', 'timetable', 'Schedule weekly lecture slots and room allocations'),
('timetable:view', 'timetable', 'View personalized weekly lecture schedules'),

-- Grievances & Complaints
('complaints:create', 'complaints', 'Submit student grievance or service request'),
('complaints:review', 'complaints', 'Review, route, and update student complaint status'),
('complaints:resolve', 'complaints', 'Issue final resolution and close complaints'),

-- Announcements & Alerts
('announcements:publish', 'communication', 'Post university or departmental broadcasts'),
('notifications:receive', 'communication', 'Receive in-app and WebSocket system alerts'),

-- AI & Governance
('ai:copilot', 'ai', 'Query AI University Copilot with authorized context'),
('ai:generate_questions', 'ai', 'Request AI generation of draft assessment items'),
('ai:risk_analytics', 'ai', 'Review AI student early-warning risk scores'),
('audit:read', 'governance', 'Inspect security audit logs and institutional activities')
ON CONFLICT (code) DO NOTHING;

-- Map Super Admin Permissions (All permissions)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

-- Map Department Admin Permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN (
    'users:read', 'programs:manage', 'sessions:manage', 'courses:manage',
    'sections:manage', 'rooms:manage', 'enrollments:create', 'enrollments:read',
    'enrollments:update', 'attendance:read', 'exams:schedule', 'results:publish',
    'timetable:manage', 'timetable:view', 'complaints:review', 'complaints:resolve',
    'announcements:publish', 'notifications:receive', 'ai:copilot', 'ai:risk_analytics'
)
WHERE r.name = 'department_admin'
ON CONFLICT DO NOTHING;

-- Map Teacher Permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN (
    'enrollments:read', 'attendance:create', 'attendance:read', 'attendance:update',
    'assignments:create', 'assignments:grade', 'questions:manage', 'results:record',
    'timetable:view', 'announcements:publish', 'notifications:receive',
    'ai:copilot', 'ai:generate_questions', 'ai:risk_analytics'
)
WHERE r.name = 'teacher'
ON CONFLICT DO NOTHING;

-- Map Student Permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.code IN (
    'attendance:read', 'assignments:submit', 'timetable:view',
    'complaints:create', 'notifications:receive', 'ai:copilot'
)
WHERE r.name = 'student'
ON CONFLICT DO NOTHING;

COMMIT;
