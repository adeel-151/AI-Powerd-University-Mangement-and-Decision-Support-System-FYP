# Role-Permission Access Control (RBAC) Matrix

This matrix specifies the permission privileges granted to the four primary user roles in **UniSmart AI**.

| Functional Domain | Permission Name | Student | Teacher | Dept Admin | Super Admin |
|---|---|:---:|:---:|:---:|:---:|
| **Authentication** | `auth:login` | ✅ | ✅ | ✅ | ✅ |
| | `users:manage` | ❌ | ❌ | ❌ | ✅ |
| | `roles:assign` | ❌ | ❌ | ❌ | ✅ |
| **Academic Hierarchy** | `faculties:manage` | ❌ | ❌ | ❌ | ✅ |
| | `departments:manage` | ❌ | ❌ | ❌ | ✅ |
| | `courses:view` | ✅ | ✅ | ✅ | ✅ |
| | `courses:manage` | ❌ | ❌ | ✅ | ✅ |
| | `sections:manage` | ❌ | ❌ | ✅ | ✅ |
| | `rooms:manage` | ❌ | ❌ | ❌ | ✅ |
| **Enrollments** | `enrollments:view_own` | ✅ | ❌ | ❌ | ❌ |
| | `enrollments:view_section` | ❌ | ✅ | ✅ | ✅ |
| | `enrollments:manage` | ❌ | ❌ | ✅ | ✅ |
| **Attendance** | `attendance:view_own` | ✅ | ❌ | ❌ | ❌ |
| | `attendance:create` | ❌ | ✅ (Own Section) | ✅ | ✅ |
| | `attendance:edit` | ❌ | ✅ (Own Section) | ✅ | ✅ |
| | `attendance:view_all` | ❌ | ❌ | ✅ | ✅ |
| **Assessments** | `assignments:view` | ✅ | ✅ | ✅ | ✅ |
| | `assignments:create` | ❌ | ✅ (Own Section) | ✅ | ✅ |
| | `submissions:upload` | ✅ (Own Section) | ❌ | ❌ | ❌ |
| | `submissions:grade` | ❌ | ✅ (Own Section) | ✅ | ✅ |
| | `exams:manage` | ❌ | ✅ | ✅ | ✅ |
| | `results:view_own` | ✅ | ❌ | ❌ | ❌ |
| | `results:publish` | ❌ | ✅ | ✅ | ✅ |
| **Timetable** | `timetable:view_own` | ✅ | ✅ | ✅ | ✅ |
| | `timetable:manage` | ❌ | ❌ | ✅ | ✅ |
| **Complaints** | `complaints:submit` | ✅ | ✅ | ❌ | ❌ |
| | `complaints:view_own` | ✅ | ✅ | ❌ | ❌ |
| | `complaints:resolve` | ❌ | ❌ | ✅ | ✅ |
| **AI Features** | `ai:copilot_student` | ✅ | ✅ | ✅ | ✅ |
| | `ai:questions_generate` | ❌ | ✅ | ✅ | ✅ |
| | `ai:risk_insights` | ❌ | ❌ | ✅ | ✅ |
| **Audit & Governance**| `audit:view_logs` | ❌ | ❌ | ❌ | ✅ |
| | `system:health` | ❌ | ❌ | ❌ | ✅ |
