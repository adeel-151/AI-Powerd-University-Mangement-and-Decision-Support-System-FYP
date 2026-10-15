-- ======================================================================
-- UNISMART AI — PostgreSQL Schema Definition
-- File: 15_indexes_constraints.sql
-- Description: Production B-Tree, Compound, and Partial Performance Indexes
-- ======================================================================

-- ----------------------------------------------------------------------
-- 1. Identity, Roles & Permissions Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
CREATE INDEX IF NOT EXISTS idx_role_permissions_permission_id ON role_permissions(permission_id);

-- ----------------------------------------------------------------------
-- 2. University Academic Structure Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_departments_faculty_id ON departments(faculty_id);
CREATE INDEX IF NOT EXISTS idx_programs_department_id ON programs(department_id);
CREATE INDEX IF NOT EXISTS idx_academic_sessions_active ON academic_sessions(is_active) WHERE is_active = TRUE;

-- ----------------------------------------------------------------------
-- 3. Students & Faculty Profile Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_students_program_id ON students(program_id);
CREATE INDEX IF NOT EXISTS idx_students_roll_number ON students(roll_number);
CREATE INDEX IF NOT EXISTS idx_students_registration_no ON students(registration_no);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
CREATE INDEX IF NOT EXISTS idx_teachers_department_id ON teachers(department_id);
CREATE INDEX IF NOT EXISTS idx_teachers_employee_id ON teachers(employee_id);

-- ----------------------------------------------------------------------
-- 4. Facilities, Courses, and Sections Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_rooms_building_type ON rooms(building, room_type);
CREATE INDEX IF NOT EXISTS idx_courses_department_id ON courses(department_id);
CREATE INDEX IF NOT EXISTS idx_courses_code ON courses(course_code);
CREATE INDEX IF NOT EXISTS idx_sections_course_id ON sections(course_id);
CREATE INDEX IF NOT EXISTS idx_sections_session_id ON sections(session_id);
CREATE INDEX IF NOT EXISTS idx_sections_teacher_id ON sections(teacher_id);
CREATE INDEX IF NOT EXISTS idx_course_prereq_course ON course_prerequisites(course_id);
CREATE INDEX IF NOT EXISTS idx_course_prereq_target ON course_prerequisites(prerequisite_course_id);

-- ----------------------------------------------------------------------
-- 5. Student Enrollment Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_enrollments_student_id ON enrollments(student_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_section_id ON enrollments(section_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_status ON enrollments(status);

-- ----------------------------------------------------------------------
-- 6. Attendance Indexes (Optimized for real-time aggregation & calculation)
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_section_date ON attendance_sessions(section_id, session_date DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_sessions_teacher_id ON attendance_sessions(teacher_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_session_id ON attendance_records(session_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_student_status ON attendance_records(student_id, status);

-- ----------------------------------------------------------------------
-- 7. Coursework, Question Bank, Exams, and Results Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_assignments_section_id ON assignments(section_id);
CREATE INDEX IF NOT EXISTS idx_assignments_due_date ON assignments(due_date);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_student_id ON submissions(student_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_questions_course_difficulty ON questions(course_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_questions_approval ON questions(approval_status);
CREATE INDEX IF NOT EXISTS idx_exams_section_date ON exams(section_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_results_exam_id ON results(exam_id);
CREATE INDEX IF NOT EXISTS idx_results_student_id ON results(student_id);

-- ----------------------------------------------------------------------
-- 8. Timetable Allocation Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_timetable_section ON timetable_slots(section_id);
CREATE INDEX IF NOT EXISTS idx_timetable_room_day_time ON timetable_slots(room_id, day_of_week, start_time, end_time);

-- ----------------------------------------------------------------------
-- 9. Complaints & Grievance Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_complaints_student_id ON complaints(student_id);
CREATE INDEX IF NOT EXISTS idx_complaints_department_id ON complaints(department_id);
CREATE INDEX IF NOT EXISTS idx_complaints_status_priority ON complaints(status, priority);
CREATE INDEX IF NOT EXISTS idx_complaint_history_complaint_id ON complaint_status_history(complaint_id, created_at DESC);

-- ----------------------------------------------------------------------
-- 10. Communication & Notification Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_announcements_audience ON announcements(target_audience, target_id, is_published);
CREATE INDEX IF NOT EXISTS idx_announcements_published_at ON announcements(published_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id) WHERE is_read = FALSE;
CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications(user_id, created_at DESC);

-- ----------------------------------------------------------------------
-- 11. AI Copilot & Risk Scoring Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON ai_conversations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conversation ON ai_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_ai_risk_student_section ON ai_risk_assessments(student_id, section_id);
CREATE INDEX IF NOT EXISTS idx_ai_risk_flagged ON ai_risk_assessments(risk_band) WHERE is_flagged = TRUE;

-- ----------------------------------------------------------------------
-- 12. Security Audit Log Indexes
-- ----------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_name, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
