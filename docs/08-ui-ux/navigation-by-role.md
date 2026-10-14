# Navigation Architecture by User Role

This document details the sidebar navigation hierarchy, active page routes, and quick actions available for each persona in **UniSmart AI**.

---

## 1. Student Portal Navigation
- **Dashboard**: `/student/dashboard` (GPA summary, upcoming lectures, attendance alerts)
- **Courses & Timetable**:
  - `/student/courses` (Enrolled subjects, syllabus, instructor details)
  - `/student/timetable` (Weekly visual grid of lecture times and rooms)
- **Academic Progress**:
  - `/student/attendance` (Course-by-course attendance percentage & warnings)
  - `/student/assignments` (Due dates, submission uploader, teacher marks)
  - `/student/exams-results` (Midterm/final scores, GPA breakdown)
- **Support & Communication**:
  - `/student/ai-copilot` (Conversational AI policy & syllabus assistant)
  - `/student/complaints` (Grievance submission and tracking)
  - `/student/notifications` (Real-time announcements and alerts)

---

## 2. Teacher Portal Navigation
- **Dashboard**: `/teacher/dashboard` (Today's classes, pending grading, attendance tasks)
- **Course Administration**:
  - `/teacher/sections` (Assigned sections and student rosters)
  - `/teacher/attendance` (Roll call interface, session history)
- **Assessments & Evaluation**:
  - `/teacher/assignments` (Create assignments, grade student submissions)
  - `/teacher/question-bank` (Question archives + AI Question Generator)
  - `/teacher/exams-results` (Exam marks entry, grade curves)
- **Intelligence & Outreach**:
  - `/teacher/student-insights` (Attendance deficits and performance warnings)
  - `/teacher/ai-copilot` (Teaching assistant, syllabus drafter)
  - `/teacher/announcements` (Section and department broadcasts)

---

## 3. Department Admin (HOD) Portal Navigation
- **Dashboard**: `/department-admin/dashboard` (Department KPIs, at-risk student count, complaints)
- **Academic Setup**:
  - `/department-admin/students` (Student roster, enrollment management)
  - `/department-admin/teachers` (Faculty allocations, workload metrics)
  - `/department-admin/courses-sections` (Course offerings and section creation)
  - `/department-admin/timetable-management` (Visual drag-and-drop timetable builder with conflict engine)
- **Decision Support**:
  - `/department-admin/analytics` (Attendance trends, course pass rates)
  - `/department-admin/complaints` (Grievance triage, assignment, and resolution)
  - `/department-admin/reports` (Accreditation and semester summary exports)

---

## 4. Super Admin (System Administrator) Navigation
- **Dashboard**: `/super-admin/dashboard` (System uptime, database pool status, AI service health)
- **Organization Structure**:
  - `/super-admin/faculties-departments` (University faculties and departments)
  - `/super-admin/programs-courses` (Degree programs and master course catalog)
  - `/super-admin/academic-sessions` (Semester calendar configuration)
- **Security & Governance**:
  - `/super-admin/users-roles` (User provisioning, password resets, RBAC assignments)
  - `/super-admin/audit-logs` (Immutable audit event explorer)
  - `/super-admin/system-health` (Real-time telemetry and database metrics)
  - `/super-admin/settings` (Global environment configurations)
