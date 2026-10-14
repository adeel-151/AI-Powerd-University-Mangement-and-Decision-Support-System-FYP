# Requirements Traceability Matrix (RTM)

The Requirements Traceability Matrix maps user stories to functional requirements, architectural components, database entities, and test suites, guaranteeing complete bidirectional verification.

| User Story | Functional Req | Architectural Component | Primary Database Table(s) | Verification Test Suite |
|---|---|---|---|---|
| **US-STU-01** (View Attendance) | FR-ATTN-04, FR-ATTN-05 | `AttendanceService`, `AttendancePage` | `attendance_records`, `attendance_sessions` | `attendance-flow.test.js` |
| **US-STU-02** (AI Policy Copilot)| FR-AI-01, FR-AI-02 | `CopilotService`, `RAGRetriever` | `ai_conversations`, `ai_messages` | `test_copilot.py`, `ai-copilot-workflow.spec.js` |
| **US-STU-03** (View Timetable) | FR-TIME-04 | `TimetableService`, `TimetablePage` | `timetable_slots`, `rooms` | `timetable.test.js` |
| **US-STU-04** (Upload Assignment) | FR-ASSESS-02 | `SubmissionsService`, `FileStorage` | `submissions`, `assignments` | `assessment-results.test.js` |
| **US-STU-05** (Submit Grievance) | FR-COMP-01, FR-COMP-02 | `ComplaintsService`, `ComplaintsPage`| `complaints`, `complaint_status_history`| `complaint-flow.test.js` |
| **US-TEA-01** (Roll Call) | FR-ATTN-01, FR-ATTN-02 | `AttendanceController`, `AttendanceService` | `attendance_sessions`, `attendance_records` | `attendance-flow.test.js` |
| **US-TEA-02** (Generate Questions)| FR-AI-03 | `QuestionGenerationService` | `questions` (status: draft) | `test_question_generation.py` |
| **US-TEA-03** (Approve Questions) | FR-AI-04 | `QuestionsRepository`, `TeacherPortal` | `questions` | `teacher-workflow.spec.js` |
| **US-TEA-04** (Enter Exam Marks) | FR-ASSESS-05 | `ResultsService`, `ResultsController` | `results`, `exams` | `assessment-results.test.js` |
| **US-ADM-01** (Clash-Free Timetable)| FR-TIME-01, FR-TIME-02 | `TimetableConflictEngine` | `timetable_slots`, `rooms`, `sections` | `timetable.test.js` |
| **US-ADM-02** (At-Risk Attendance) | FR-ATTN-05, FR-AI-06 | `RiskScoringService`, `Analytics` | `attendance_records`, `students` | `analytics.test.js` |
| **US-ADM-03** (Triage Complaints) | FR-COMP-03, FR-AI-05 | `ComplaintClassifier`, `ComplaintsService` | `complaints` | `complaint-flow.test.js` |
| **US-SYS-01** (Audit Logs) | FR-GOV-03 | `AuditService`, `AuditMiddleware` | `audit_logs` | `security-testing.md`, `role-boundaries.test.js` |
| **US-SYS-02** (Manage Users/RBAC) | FR-AUTH-02, FR-AUTH-04 | `UsersService`, `AuthMiddleware` | `users`, `roles`, `permissions` | `auth-flow.test.js`, `role-boundaries.test.js` |
| **US-SYS-03** (System Health) | NFR-REL-01, NFR-REL-02 | `HealthController`, `Logger` | System metadata | `health.routes.test.js` |
