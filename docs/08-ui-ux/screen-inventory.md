# Screen Inventory

This document compiles the exhaustive inventory of all 42 frontend user interfaces in **UniSmart AI**.

---

## 1. Public & Authentication Screens (4)
1. `landing-page.jsx`: University public landing page with portal entry points.
2. `login-page.jsx`: Authenticated login form with role routing.
3. `forgot-password-page.jsx`: Password recovery request form.
4. `reset-password-page.jsx`: Token-based new password setter.

## 2. Student Portal Screens (11)
5. `student/dashboard-page.jsx`: Overview of GPA, attendance warnings, schedule.
6. `student/profile-page.jsx`: Personal records and academic standing.
7. `student/courses-page.jsx`: Enrolled courses, credit hours, instructors.
8. `student/timetable-page.jsx`: Weekly interactive lecture schedule.
9. `student/attendance-page.jsx`: Course-by-course attendance logs and percentages.
10. `student/assignments-page.jsx`: Homework instructions and submission uploader.
11. `student/assessments-page.jsx`: Continuous evaluation breakdown.
12. `student/exams-results-page.jsx`: Midterm/final grades and unofficial transcript.
13. `student/complaints-page.jsx`: Grievance submission and status tracker.
14. `student/notifications-page.jsx`: Inbox of announcements and alerts.
15. `student/ai-copilot-page.jsx`: Conversational RAG Q&A interface.

## 3. Teacher Portal Screens (10)
16. `teacher/dashboard-page.jsx`: Daily schedule, active tasks, quick roll call.
17. `teacher/courses-page.jsx`: Curriculum courses taught.
18. `teacher/sections-page.jsx`: Student rosters and contact lists.
19. `teacher/attendance-page.jsx`: One-click section attendance roll call interface.
20. `teacher/assignments-page.jsx`: Create assignments and grade submissions.
21. `teacher/question-bank-page.jsx`: Question bank + AI Bloom's generator.
22. `teacher/exams-results-page.jsx`: Exam marks entry and grade curves.
23. `teacher/student-insights-page.jsx`: At-risk student early warning views.
24. `teacher/announcements-page.jsx`: Section broadcast composer.
25. `teacher/ai-copilot-page.jsx`: AI teaching assistant.

## 4. Department Admin (HOD) Screens (8)
26. `department-admin/dashboard-page.jsx`: Department metrics, KPIs, risk indicators.
27. `department-admin/students-page.jsx`: Department student roster and enrollments.
28. `department-admin/teachers-page.jsx`: Faculty allocations and workload metrics.
29. `department-admin/courses-sections-page.jsx`: Course offerings and section setup.
30. `department-admin/timetable-management-page.jsx`: Timetable scheduler with clash engine.
31. `department-admin/complaints-page.jsx`: Grievance triage and resolution desk.
32. `department-admin/analytics-page.jsx`: Attendance trends and grade distributions.
33. `department-admin/reports-page.jsx`: Semester report exporter.

## 5. Super Admin Screens (9)
34. `super-admin/dashboard-page.jsx`: System uptime, telemetry, database pool.
35. `super-admin/users-roles-page.jsx`: Account provisioning and RBAC.
36. `super-admin/faculties-departments-page.jsx`: Academic organizational hierarchy.
37. `super-admin/programs-courses-page.jsx`: Master program curricula.
38. `super-admin/academic-sessions-page.jsx`: Semester calendars.
39. `super-admin/audit-logs-page.jsx`: Immutable security audit log explorer.
40. `super-admin/system-health-page.jsx`: Database and AI microservice health checks.
41. `super-admin/ai-governance-page.jsx`: AI usage metrics and RAG index re-indexer.
42. `super-admin/settings-page.jsx`: Global configuration settings.
