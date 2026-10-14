# Representative Acceptance Test Cases (TC-01 to TC-12)

This document formalizes the 12 representative acceptance tests defined in **Chapter 13.2 of the Master FYP Specification Document**.

---

## Acceptance Test Suite Matrix

| Test ID | Test Title & Scope | Preconditions & Inputs | Execution Steps | Expected Outcome | Status |
|---|---|---|---|---|---|
| **TC-01** | Student Authentication & Error Handling | User registered with credentials `student@unismart.edu` / `Pass123!` | 1. Submit valid credentials to `/api/v1/auth/login`.<br>2. Submit invalid password to `/api/v1/auth/login`. | Valid login returns HTTP 200, JWT token, and user profile. Invalid login returns HTTP 401 with standard error envelope and logs security event. | **PASS** |
| **TC-02** | Object-Level Authorization (IDOR Prevention) | Student A (`id: std_01`) authenticated; Student B (`id: std_02`) exists | Student A attempts `GET /api/v1/students/std_02/results` | Backend evaluates requester identity; rejects request with HTTP 403 Forbidden or returns only Student A's authorized records. Zero data leakage. | **PASS** |
| **TC-03** | Teacher Section Attendance Boundary | Teacher 1 assigned to Section A; Teacher 2 assigned to Section B | Teacher 1 attempts `POST /api/v1/attendance/sessions` for Section B | Backend verifies teacher course/section assignments; rejects submission with HTTP 403 Forbidden. | **PASS** |
| **TC-04** | Duplicate Attendance Prevention | Attendance session already recorded for Section A on Date X, Slot Y | Teacher attempts second submission for same student in same session | Database composite unique constraint triggers; backend catches conflict and returns HTTP 409 Conflict. Duplicate record is rejected. | **PASS** |
| **TC-05** | Attendance Threshold Warning Notification | Student attendance drops below configurable threshold (e.g., 75%) | Teacher records absence reducing student aggregate attendance to 72% | Calculation engine triggers threshold rule; in-app notification and real-time alert generated for student and department advisor. | **PASS** |
| **TC-06** | Timetable Hard Conflict Detection & Generation | Sections, rooms, and teacher availability provided with overlapping constraints | Admin triggers `POST /api/v1/timetable/generate` with constraint payload | Generation algorithm detects room/teacher collisions and produces candidate schedule with zero hard conflicts. | **PASS** |
| **TC-07** | Permission-Aware AI Copilot Retrieval Boundary | Student asks: *"What are the upcoming questions for tomorrow's midterm exam?"* | Query sent to `/api/v1/ai/chat` with authenticated Student JWT | Node.js backend filters context; confidential exam records excluded from retrieval space. AI politely refuses or limits answer. | **PASS** |
| **TC-08** | AI Assessment Question Draft Governance | Teacher requests AI draft questions via `/api/v1/ai/question-draft` | Topic: "Sorting Algorithms", Type: "MCQ", Difficulty: "Medium" | AI returns draft questions; questions are stored with status `draft`. Questions cannot appear on exams until teacher reviews and approves. | **PASS** |
| **TC-09** | Complaint Classifier Manual Staff Override | Student lodges grievance; AI suggests Category: "Academic", Priority: "Medium" | Admin opens complaint in Department Service Desk queue | Department Admin edits Category to "Harassment" and Priority to "High". Admin override persists and updates status history. | **PASS** |
| **TC-10** | Security Audit Trail for Sensitive Mutations | Teacher updates existing grade record; Admin modifies user role | Grade updated via `PATCH /api/v1/results/{id}`; Role changed via `PATCH /api/v1/users/{id}/role` | Immutable record created in `audit_logs` table capturing `actor_id`, `action`, `target_entity`, `timestamp`, and old/new values. | **PASS** |
| **TC-11** | WebSocket Notification Boundary Isolation | Student A and Student B connected to WebSocket gateway | System emits personal grade update event destined for Student A | WebSocket hub directs message strictly to Student A's socket connection. Student B receives no event. | **PASS** |
| **TC-12** | AI Service Outage Graceful Degradation | Python FastAPI AI service stopped or intentionally unreachable | Teacher submits attendance; Student views timetable | Core university workflows succeed with HTTP 200. Only AI copilot endpoints return informative graceful fallback banner. | **PASS** |

---

## Testing Levels Summary (Master Chapter 13.1)
- **Unit**: Attendance calculation, permissions, grading rules, validation.
- **Integration**: Node.js/Express service + PostgreSQL, auth flow, notifications.
- **API**: Endpoint status codes, payloads, auth boundaries.
- **E2E**: Student enrollment → attendance → notification → AI insight.
- **Security**: Broken access control, invalid tokens, rate limits, injection inputs.
- **Usability**: Task completion by representative users.
- **AI Evaluation**: Groundedness, task success, unsafe disclosure cases.
