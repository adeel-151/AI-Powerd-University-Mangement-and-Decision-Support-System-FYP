# Screen Inventory

This document inventories all **38 distinct implemented React page components** mapped across **44 portal routes** in `frontend/src/routes/app-routes.jsx`, built with the **Sovereign Oxford & Burnished Teal** design system (`frontend/src/styles/index.css`).

---

## 1. Public & Authentication

| Route | Component | Audience | Primary Purpose & Implemented Behavior |
| :--- | :--- | :--- | :--- |
| `/login` | `LoginPage` | Unauthenticated users | Credential login, role-portal auto-routing, 2FA challenge verification (`/api/v1/auth/verify-2fa`), and Forgot / Reset Password recovery flow. |

---

## 2. Student Portal (`/student/*`)

| Route | Component | Primary Purpose & Implemented Behavior |
| :--- | :--- | :--- |
| `/student` | `StudentDashboard` | Personalized academic snapshot: attendance %, active enrollments, upcoming assessments, fee balance alerts, and quick links. |
| `/student/timetable` | `StudentTimetablePage` | Section-scoped weekly class timetable grid with room, instructor, and real-time `timetable_updated` synchronization. |
| `/student/courses` | `StudentCoursesPage` | Enrolled courses, credit hours, syllabus metadata, and section instructor assignments. |
| `/student/attendance` | `StudentAttendancePage` | Course-by-course attendance percentages, session presence logs, and threshold alerts. |
| `/student/assessments` | `StudentAssessmentsPage` | Upcoming/past quizzes, assignments, midterms, finals, weightages, and submission status. |
| `/student/results` | `StudentResultsPage` | Published grades, semester GPA / cumulative CGPA breakdown, and result history. |
| `/student/fees` | `StudentFeesPage` | Fee invoices, due dates, payment history, and pending challan status. |
| `/student/complaints` | `StudentComplaintsPage` | Complaint submission with `location` and optional `evidenceUrl`, real-time SLA status updates (`complaint_updated`), and student satisfaction `feedback` rating upon resolution. |
| `/student/notifications` | `StudentNotificationsPage` | Live notification inbox, unread/read state management, and WebSocket-pushed broadcast alerts. |
| `/student/profile` | `ProfileSettingsPage` | Account profile settings, password update, 2FA toggle (`/profile/2fa/toggle`), active session revocation (`/profile/sessions/revoke-others`), and profile change requests (`/profile/requests`). |

---

## 3. Teacher Portal (`/teacher/*`)

| Route | Component | Primary Purpose & Implemented Behavior |
| :--- | :--- | :--- |
| `/teacher` | `TeacherDashboard` | Faculty overview: assigned sections, daily lecture slots, pending grading, and quick navigation. |
| `/teacher/classes` | `TeacherClassesPage` | Assigned course sections, student rosters, and section academic metadata. |
| `/teacher/attendance` | `TeacherAttendancePage` | Date-scoped lecture attendance marking and automatic telemetry updates. |
| `/teacher/assessments` | `TeacherAssessmentsPage` | Create/manage course assessments, publish grades/marks, and trigger result recalculation. |
| `/teacher/questions` | `TeacherQuestionsPage` | Assessment question bank management and AI-assisted question generation (`/api/v1/ai/generate-questions`). |
| `/teacher/announcements` | `TeacherAnnouncementsPage` | Section and institutional announcement authoring with instant WebSocket delivery. |
| `/teacher/proctoring` | `ExamProctoringPage` | Exam proctoring telemetry monitor displaying anomaly severity scores and live `proctoring_alert` events. |
| `/teacher/profile` | `ProfileSettingsPage` | Shared account security, 2FA, password, and active session management view. |

---

## 4. Department Admin Portal (`/dept-admin/*`)

| Route | Component | Primary Purpose & Implemented Behavior |
| :--- | :--- | :--- |
| `/dept-admin` | `DeptAdminDashboard` | Departmental command center: section capacity, faculty allocation, KPI bento grid, department charts (`chart-theme.js`), and departmental alerts. |
| `/dept-admin/courses` | `DeptCoursesPage` | Department course catalog CRUD, credit rules, prerequisites, and semester mapping. |
| `/dept-admin/sections` | `DeptSectionsPage` | Cohort/section management, seat capacities, student enrollments, and section transfers. |
| `/dept-admin/faculty` | `DeptFacultyPage` | Departmental faculty directory, workload distribution, and course assignment overview. |
| `/dept-admin/faculty/:id` | `DeptFacultyDetailsPage` | Detailed faculty profile, assigned sections, timetable load, and teaching history. |
| `/dept-admin/students` | `DeptStudentsPage` | Department student roster, CGPA filters, attendance status, and academic standing. |
| `/dept-admin/timetable` | `DeptTimetablePage` | Department schedule management embedding `TimetableCollisionStudio` with conflict highlighting and approval publishing. |
| `/dept-admin/exams` | `DeptExamsPage` | Department exam schedules, invigilator duty assignment, and venue validation. |
| `/dept-admin/proctoring` | `ExamProctoringPage` | Live departmental exam proctoring telemetry dashboard. |
| `/dept-admin/ai-analytics` | `AiAnalyticsPage` | Student academic risk telemetry, synchronous or `202` async risk recalculation, risk flagging (`/ai/risk/:id/flag`), and automated warning dispatch (`/ai/risk/send-warning`). |
| `/dept-admin/complaints` | `DeptComplaintsPage` | Department complaint triage queue with AI triage assistance (`/ai/triage-complaint`), assignment, resolution notes, and live status sync. |
| `/dept-admin/profile` | `ProfileSettingsPage` | Shared account security, 2FA, password, and active session management view. |

---

## 5. Super Admin Portal (`/admin/*`)

| Route | Component | Primary Purpose & Implemented Behavior |
| :--- | :--- | :--- |
| `/admin` | `AdminDashboard` | Institution-wide executive command center: real-time KPI bento cards, enrollment & financial Recharts telemetry (`chart-theme.js`), complaint SLA summary, AI risk alerts, and system readiness cards. |
| `/admin/students` | `StudentsPage` | University-wide student directory with multi-filter search, enrollment inspection, and detail drilldown. |
| `/admin/students/:id` | `StudentDetailPage` | Comprehensive student 360 profile: enrollments, attendance, results, fees, complaints, and risk factors. |
| `/admin/teachers` | `TeachersPage` | University-wide faculty directory and departmental assignment management. |
| `/admin/academics` | `AcademicsPage` | Institutional structure management: faculties, departments, programs, semesters, courses, and fee templates. |
| `/admin/timetable` | `TimetablePage` | Global timetable orchestration integrating `TimetableCollisionStudio`, auto-generation (`/timetable/auto-generate`), AI constraint optimization (`/ai/timetable/optimize`), and approval lock (`/timetable/approve`). |
| `/admin/exams` | `ExamsPage` | University-wide examination schedule control, room conflict prevention, and publication controls. |
| `/admin/proctoring` | `ExamProctoringPage` | Global live exam proctoring monitoring view. |
| `/admin/ai-analytics` | `AiAnalyticsPage` | Global AI risk telemetry, AI gateway usage/latency metrics (`/ai/metrics`), grounded evaluation snapshot (`/ai/evaluation`), and risk intervention tools. |
| `/admin/users` | `UsersPage` | Identity and RBAC user lifecycle management: account provisioning, role assignment, status toggle, and credential reset support. |
| `/admin/system` | `SystemPage` | System operations console: global feature flags (`/system/feature-flags`), runtime settings (`/system/settings`), background job queue monitor (`/system/jobs`), and streaming `.json.gz` backup create/restore/download controls (`/system/backup*`). |
| `/admin/audit-logs` | `AuditLogsPage` | Immutable governance audit trail searchable by actor, action, entity, and timestamp. |
| `/admin/profile` | `ProfileSettingsPage` | Shared account security, 2FA, password, and active session management view. |

---

## 6. Global Shell, Shared Studios & Overlays

| Module | File Path | Purpose |
| :--- | :--- | :--- |
| Portal Shell & Header | `frontend/src/layouts/dashboard-layout.jsx` | Role-scoped collapsible sidebar, Light/Dark theme switch, `Live Sync` WebSocket connection indicator, and global utility modals. |
| Command Palette (`Ctrl+K`) | `frontend/src/layouts/dashboard-layout.jsx` (`CommandPalette`) | Keyboard-driven quick navigation across role-authorized routes and common actions. |
| Hotkey Reference (`?`) | `frontend/src/layouts/dashboard-layout.jsx` (`HotkeysModal`) | Interactive shortcut cheat-sheet overlay (`Ctrl+K`, `?`). |
| Notifications & Announcements | `frontend/src/layouts/dashboard-layout.jsx` (`NotificationsPopover`, `AnnouncementsModal`) | Real-time unread notification drawer and institutional announcement modal synced over WebSockets. |
| AI Copilot Widget | `frontend/src/layouts/dashboard-layout.jsx` (`AiCopilotWidget`) | Persistent RBAC-scoped Copilot drawer consuming `/api/v1/ai/chat/stream` SSE streams with feedback controls (`/ai/messages/:id/feedback`). |
| Timetable Collision Studio | `frontend/src/features/timetable/timetable-collision-studio.jsx` | Interactive weekly conflict analyzer and schedule workbench styled in Sovereign Oxford & Burnished Teal tokens, shared across `/admin/timetable` and `/dept-admin/timetable`. |
