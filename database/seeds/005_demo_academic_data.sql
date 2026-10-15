-- ======================================================================
-- UNISMART AI — Database Seed Fixture
-- File: 005_demo_academic_data.sql
-- Description: Realistic operational data (Sections, Enrollments, Timetable,
-- Attendance, Assignments, Exams, Complaints, Announcements, AI Chat)
-- ======================================================================

BEGIN;

-- 1. Course Sections
INSERT INTO sections (course_id, session_id, teacher_id, section_name, max_capacity, status) VALUES
((SELECT id FROM courses WHERE course_code = 'CS-202'),
 (SELECT id FROM academic_sessions WHERE code = 'F26'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-101'),
 'BSCS-5A', 45, 'open'),

((SELECT id FROM courses WHERE course_code = 'CS-301'),
 (SELECT id FROM academic_sessions WHERE code = 'F26'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-102'),
 'BSCS-5A', 45, 'open')
ON CONFLICT (course_id, session_id, section_name) DO NOTHING;

-- 2. Student Enrollments
INSERT INTO enrollments (student_id, section_id, status) VALUES
-- CS-202 Enrollments
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-001'),
 (SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'), 'enrolled'),
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-002'),
 (SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'), 'enrolled'),
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-003'),
 (SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'), 'enrolled'),

-- CS-301 Enrollments
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-001'),
 (SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-301' AND s.section_name = 'BSCS-5A'), 'enrolled'),
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-002'),
 (SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-301' AND s.section_name = 'BSCS-5A'), 'enrolled'),
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-003'),
 (SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-301' AND s.section_name = 'BSCS-5A'), 'enrolled')
ON CONFLICT (student_id, section_id) DO NOTHING;

-- 3. Timetable Slots
INSERT INTO timetable_slots (section_id, room_id, day_of_week, start_time, end_time) VALUES
((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'),
 (SELECT id FROM rooms WHERE room_number = 'LH-01' AND building = 'Academic Block A'),
 'monday', '09:00:00', '10:30:00'),

((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'),
 (SELECT id FROM rooms WHERE room_number = 'Lab-101' AND building = 'Computing Complex'),
 'wednesday', '11:00:00', '13:00:00'),

((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-301' AND s.section_name = 'BSCS-5A'),
 (SELECT id FROM rooms WHERE room_number = 'LH-02' AND building = 'Academic Block A'),
 'tuesday', '10:00:00', '11:30:00')
ON CONFLICT (room_id, day_of_week, start_time) DO NOTHING;

-- 4. Attendance Sessions & Student Records
-- Session 1
INSERT INTO attendance_sessions (section_id, teacher_id, room_id, session_date, slot_number, topic_covered) VALUES
((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-101'),
 (SELECT id FROM rooms WHERE room_number = 'LH-01' AND building = 'Academic Block A'),
 '2026-10-06', 1, 'Relational Model, Cardinalities & ERD Decomposition')
ON CONFLICT (section_id, session_date, slot_number) DO NOTHING;

INSERT INTO attendance_records (session_id, student_id, status, remarks) VALUES
((SELECT id FROM attendance_sessions WHERE session_date = '2026-10-06' AND slot_number = 1),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-001'), 'present', 'On time'),
((SELECT id FROM attendance_sessions WHERE session_date = '2026-10-06' AND slot_number = 1),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-002'), 'present', 'On time'),
((SELECT id FROM attendance_sessions WHERE session_date = '2026-10-06' AND slot_number = 1),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-003'), 'late', 'Arrived 15 minutes after start')
ON CONFLICT (session_id, student_id) DO NOTHING;

-- Session 2
INSERT INTO attendance_sessions (section_id, teacher_id, room_id, session_date, slot_number, topic_covered) VALUES
((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-101'),
 (SELECT id FROM rooms WHERE room_number = 'LH-01' AND building = 'Academic Block A'),
 '2026-10-13', 1, 'PostgreSQL Schema Design, Check Constraints & Triggers')
ON CONFLICT (section_id, session_date, slot_number) DO NOTHING;

INSERT INTO attendance_records (session_id, student_id, status, remarks) VALUES
((SELECT id FROM attendance_sessions WHERE session_date = '2026-10-13' AND slot_number = 1),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-001'), 'present', 'Active class participation'),
((SELECT id FROM attendance_sessions WHERE session_date = '2026-10-13' AND slot_number = 1),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-002'), 'present', 'On time'),
((SELECT id FROM attendance_sessions WHERE session_date = '2026-10-13' AND slot_number = 1),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-003'), 'absent', 'Unexcused absence')
ON CONFLICT (session_id, student_id) DO NOTHING;

-- 5. Coursework Assignment & Student Submissions
INSERT INTO assignments (section_id, teacher_id, title, description, due_date, max_marks) VALUES
((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-101'),
 'Assignment 1: Relational Schema & 3NF Normalization',
 'Model a university management domain into Third Normal Form (3NF), specify all primary/foreign keys, and submit DDL scripts.',
 '2026-10-25 23:59:59+05', 50.00)
ON CONFLICT DO NOTHING;

INSERT INTO submissions (assignment_id, student_id, submission_text, marks_obtained, feedback, graded_by, graded_at, status) VALUES
((SELECT id FROM assignments WHERE title LIKE 'Assignment 1%'),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-001'),
 'Attached complete PostgreSQL DDL schema with 28 tables in 3NF and comprehensive constraints.',
 48.00, 'Superb relational structure, composite keys, and triggers.',
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-101'),
 CURRENT_TIMESTAMP, 'graded')
ON CONFLICT (assignment_id, student_id) DO NOTHING;

-- 6. Question Bank Items
INSERT INTO questions (course_id, creator_id, question_text, question_type, bloom_taxonomy_level, difficulty, options, correct_answer, explanation, is_ai_generated, approval_status) VALUES
((SELECT id FROM courses WHERE course_code = 'CS-202'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-101'),
 'Which of the following conditions is required for a relation to be in Boyce-Codd Normal Form (BCNF)?',
 'mcq', 'Understand', 'medium',
 '[{"key": "A", "text": "Every determinant is a candidate key"}, {"key": "B", "text": "No partial dependencies on non-prime attributes"}, {"key": "C", "text": "Every multi-valued dependency is eliminated"}, {"key": "D", "text": "All non-prime attributes are transitively dependent"}]'::jsonb,
 'A',
 'A relation is in BCNF if and only if for every functional dependency X -> Y, X is a superkey.',
 FALSE, 'approved'),

((SELECT id FROM courses WHERE course_code = 'CS-301'),
 (SELECT id FROM teachers WHERE employee_id = 'EMP-CS-102'),
 'Under what condition is the A* graph search guaranteed to find an optimal solution?',
 'mcq', 'Apply', 'medium',
 '[{"key": "A", "text": "Heuristic is consistent and admissible"}, {"key": "B", "text": "Heuristic is overestimating actual cost"}, {"key": "C", "text": "Step cost is negative"}, {"key": "D", "text": "Depth-first frontier is used"}]'::jsonb,
 'A',
 'For graph search, A* is optimal if the heuristic h(n) is consistent (monotonic), which implies admissibility.',
 TRUE, 'approved')
ON CONFLICT DO NOTHING;

-- 7. Examinations & Results
INSERT INTO exams (section_id, exam_type, title, exam_date, start_time, end_time, room_id, total_marks, weightage_percent, is_published) VALUES
((SELECT s.id FROM sections s JOIN courses c ON s.course_id = c.id WHERE c.course_code = 'CS-202' AND s.section_name = 'BSCS-5A'),
 'midterm', 'CS-202 Midterm Examination', '2026-11-15', '09:00:00', '11:00:00',
 (SELECT id FROM rooms WHERE room_number = 'LH-01' AND building = 'Academic Block A'),
 50.00, 25.00, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO results (exam_id, student_id, marks_obtained, grade_letter, remarks, published_at) VALUES
((SELECT id FROM exams WHERE title = 'CS-202 Midterm Examination'),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-001'), 46.50, 'A', 'Excellent performance in SQL queries and normalization', CURRENT_TIMESTAMP),
((SELECT id FROM exams WHERE title = 'CS-202 Midterm Examination'),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-002'), 48.00, 'A+', 'Outstanding theoretical and analytical answers', CURRENT_TIMESTAMP),
((SELECT id FROM exams WHERE title = 'CS-202 Midterm Examination'),
 (SELECT id FROM students WHERE roll_number = 'BSCS-F22-003'), 31.00, 'C+', 'Needs improvement on Boyce-Codd Normal Form and indexing', CURRENT_TIMESTAMP)
ON CONFLICT (exam_id, student_id) DO NOTHING;

-- 8. Grievance / Complaint
INSERT INTO complaints (student_id, department_id, category, title, description, priority, status, ai_predicted_category, ai_urgency_score) VALUES
((SELECT id FROM students WHERE roll_number = 'BSCS-F22-003'),
 (SELECT id FROM departments WHERE code = 'CS'),
 'facilities',
 'Lab-101 Air Conditioning Failure',
 'The air conditioning units in Computing Complex Lab-101 have been malfunctioning during afternoon lab sessions, causing workstation overheating.',
 'medium',
 'assigned',
 'facilities',
 0.65)
ON CONFLICT DO NOTHING;

-- 9. Announcements
INSERT INTO announcements (author_id, target_audience, title, content, priority, is_published) VALUES
((SELECT id FROM users WHERE email = 'cs.admin@unismart.edu'),
 'all',
 'Final Year Project (FYP) Mid-Term Evaluation Schedule 2026',
 'All final-year undergraduate students and supervisors are notified that the Fall 2026 FYP Phase 1 defense presentations will commence on November 20, 2026.',
 'high',
 TRUE)
ON CONFLICT DO NOTHING;

-- 10. AI Copilot Conversation & Message Sample
INSERT INTO ai_conversations (user_id, title, model_name) VALUES
((SELECT id FROM users WHERE email = 'adeel.student@unismart.edu'),
 'Inquiry on University Attendance Policy',
 'gpt-4o-mini')
ON CONFLICT DO NOTHING;

INSERT INTO ai_messages (conversation_id, sender_role, content, sources, latency_ms) VALUES
((SELECT id FROM ai_conversations WHERE title = 'Inquiry on University Attendance Policy' LIMIT 1),
 'user',
 'What is the minimum attendance required to appear in final examinations for Fall 2026?',
 NULL,
 120),

((SELECT id FROM ai_conversations WHERE title = 'Inquiry on University Attendance Policy' LIMIT 1),
 'assistant',
 'According to Section 4.4 of the University Academic Regulations Handbook 2026, students must maintain a minimum of 75% attendance in each registered course section to be eligible for the semester final examinations. Students whose attendance falls below 75% receive an attendance warning notice and may be debarred from sitting for the final exam.',
 '[{"source": "Academic_Regulations_2026.pdf", "section": "4.4 Attendance Policy", "page": 18}]'::jsonb,
 450)
ON CONFLICT DO NOTHING;

COMMIT;
