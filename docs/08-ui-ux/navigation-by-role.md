# Navigation by Role

Navigation in UniSmart AI is enforced both at the React Router layer (`frontend/src/routes/app-routes.jsx`) and inside the shared dashboard shell (`frontend/src/layouts/dashboard-layout.jsx`). Every authenticated session routes into a dedicated portal prefix matched to its RBAC role (`student`, `teacher`, `dept_admin`, or `super_admin`).

---

## 1. Global Shell Controls (`dashboard-layout.jsx`)

Available across all authenticated portals (`student`, `teacher`, `dept_admin`, `super_admin`):
- **Sidebar Navigation Rail**: Collapsible desktop navigation rail and responsive mobile drawer displaying active route highlighting and portal controls.
- **Command Palette (`Ctrl+K`)**: Instant keyboard jump menu (`CommandPalette`) scoped strictly to routes permitted for the signed-in user role.
- **Keyboard Shortcuts Modal (`?`)**: Opens `HotkeysModal` displaying available keyboard shortcuts.
- **Live Sync Status Indicator**: Displays WebSocket connection status (`ws` first-frame authenticated session) and reacts immediately to pushed domain events (`timetable_updated`, `complaint_updated`, `notification_created`, `proctoring_alert`, `job_completed`, `job_failed`).
- **Notifications & Announcements**: Header popovers (`NotificationsPopover`, `AnnouncementsModal`) synced in real time.
- **Theme Switcher**: Instant toggle between Light (`#F8FAFC` / `#FFFFFF`) and Dark (`#0F172A` / `#1E293B`) **Sovereign Oxford & Burnished Teal** surfaces.
- **AI Copilot Widget (`AiCopilotWidget`)**: Slide-over assistant streaming grounded SSE responses from `/api/v1/ai/chat/stream` within the signed-in user's RBAC scope.

---

## 2. Role Navigation Trees (`app-routes.jsx`)

### Super Admin (`/admin`)
Default role landing route: `/admin`

| Route Path | Page Component | Purpose |
| :--- | :--- | :--- |
| `/admin` | `AdminDashboard` | Executive telemetry & university KPI overview |
| `/admin/students` | `StudentsPage` | Institutional student directory |
| `/admin/students/:id` | `StudentDetailPage` | Student 360 record drilldown |
| `/admin/teachers` | `TeachersPage` | Institutional faculty directory |
| `/admin/academics` | `AcademicsPage` | Faculties, departments, programs, semesters, courses |
| `/admin/timetable` | `TimetablePage` | Master timetable & `TimetableCollisionStudio` |
| `/admin/exams` | `ExamsPage` | University exam schedules |
| `/admin/proctoring` | `ExamProctoringPage` | Live exam proctoring telemetry |
| `/admin/ai-analytics` | `AiAnalyticsPage` | Academic risk & AI evaluation telemetry |
| `/admin/users` | `UsersPage` | User & role administration |
| `/admin/system` | `SystemPage` | Settings, feature flags, jobs, `.json.gz` backups |
| `/admin/audit-logs` | `AuditLogsPage` | Security and compliance audit log stream |
| `/admin/profile` | `ProfileSettingsPage` | Account security, 2FA, session revocation |

---

### Department Admin (`/dept-admin`)
Default role landing route: `/dept-admin`

| Route Path | Page Component | Purpose |
| :--- | :--- | :--- |
| `/dept-admin` | `DeptAdminDashboard` | Department KPI & workload overview |
| `/dept-admin/courses` | `DeptCoursesPage` | Department course catalog |
| `/dept-admin/sections` | `DeptSectionsPage` | Department cohort & section rosters |
| `/dept-admin/faculty` | `DeptFacultyPage` | Department faculty directory |
| `/dept-admin/faculty/:id` | `DeptFacultyDetailsPage` | Faculty profile & workload detail |
| `/dept-admin/students` | `DeptStudentsPage` | Department student roster |
| `/dept-admin/timetable` | `DeptTimetablePage` | Department timetable & `TimetableCollisionStudio` |
| `/dept-admin/exams` | `DeptExamsPage` | Department exam schedules |
| `/dept-admin/proctoring` | `ExamProctoringPage` | Live departmental proctoring telemetry |
| `/dept-admin/ai-analytics` | `AiAnalyticsPage` | Departmental AI risk & warning controls |
| `/dept-admin/complaints` | `DeptComplaintsPage` | Department complaint triage & SLA management |
| `/dept-admin/profile` | `ProfileSettingsPage` | Account security, 2FA, session revocation |

---

### Teacher (`/teacher`)
Default role landing route: `/teacher`

| Route Path | Page Component | Purpose |
| :--- | :--- | :--- |
| `/teacher` | `TeacherDashboard` | Faculty teaching dashboard |
| `/teacher/classes` | `TeacherClassesPage` | Assigned sections & student rosters |
| `/teacher/attendance` | `TeacherAttendancePage` | Lecture attendance marking |
| `/teacher/assessments` | `TeacherAssessmentsPage` | Assessments & marks publication |
| `/teacher/questions` | `TeacherQuestionsPage` | Question bank & AI question generation |
| `/teacher/announcements` | `TeacherAnnouncementsPage` | Course/institutional announcements |
| `/teacher/proctoring` | `ExamProctoringPage` | Live exam proctoring telemetry |
| `/teacher/profile` | `ProfileSettingsPage` | Account security, 2FA, session revocation |

---

### Student (`/student`)
Default role landing route: `/student`

| Route Path | Page Component | Purpose |
| :--- | :--- | :--- |
| `/student` | `StudentDashboard` | Student academic dashboard |
| `/student/timetable` | `StudentTimetablePage` | Weekly class schedule |
| `/student/courses` | `StudentCoursesPage` | Enrolled courses |
| `/student/attendance` | `StudentAttendancePage` | Attendance breakdown |
| `/student/assessments` | `StudentAssessmentsPage` | Assessment calendar & submissions |
| `/student/results` | `StudentResultsPage` | Published results & CGPA |
| `/student/fees` | `StudentFeesPage` | Fee invoices & payment status |
| `/student/complaints` | `StudentComplaintsPage` | Complaint filing, status tracking & feedback |
| `/student/notifications` | `StudentNotificationsPage` | Notification history |
| `/student/profile` | `ProfileSettingsPage` | Account security, 2FA, session revocation |

---

## 3. Guardrails & Session Fallbacks

- **Unauthenticated Users**: Direct access to any protected route redirects cleanly to `/login`.
- **Cross-Role Protection**: Accessing another role's portal prefix (e.g., a `student` visiting `/admin/*`) is blocked at the router guard and redirected to that user's home portal. Backend APIs enforce identical RBAC checks independently via JWT middleware (`authenticate` + `authorizeRoles`).
- **Token Expiration**: Automatic refresh via `POST /api/v1/auth/refresh` keeps navigation uninterrupted; revoked or expired refresh tokens clear local auth state and return cleanly to `/login`.
