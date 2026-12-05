# UniSmart AI — Master Project Document
## AI-Powered University Management & Decision Support System

> **Confidential Academic Project Document | 2026**  
> **Document Status**: Complete Project Proposal + SRS + Technical Design  
> **Prepared for**: Academic Planning, Implementation, Testing, Demonstration, and Final Defense  
> **Academic Year**: 2026  

---

### Project Metadata & Positioning
**PROJECT POSITIONING**: A unified digital university platform that combines academic administration, role-based portals, real-time communication, analytics, and responsible AI assistance into one extensible system.

| Field | Value |
|---|---|
| **Project Title** | UniSmart AI — AI-Powered University Management & Decision Support System |
| **Project Type** | Final Year Project (FYP) |
| **Proposed Stack** | React.js + Node.js + Express.js + PostgreSQL + AI Service |
| **Frontend** | React.js, Tailwind CSS, shadcn/ui, TanStack Query |
| **Backend** | Node.js + Express.js REST API, JWT, RBAC, WebSockets |
| **AI Layer** | LLM-powered assistant + predictive/optimization services (FastAPI) |
| **Database Rationale** | PostgreSQL is the authoritative relational database for structured academic and administrative records, enforcing foreign keys, constraints, transactions, and referential integrity. |

---

### Document Control

| Item | Value |
|---|---|
| **Project Title** | UniSmart AI - AI-Powered University Management & Decision Support System |
| **Document Purpose** | Master project document covering concept, requirements, architecture, AI design, implementation, testing, deployment, and future work. |
| **Primary Audience** | FYP supervisor, evaluation committee, developers, testers, university stakeholders. |
| **Target Users** | Students, teachers, department administrators, university administrators. |
| **Primary Delivery** | Responsive web application with REST API, PostgreSQL database, AI services, and real-time communication. |
| **Recommended Scope** | Core modules + selected AI capabilities delivered as a reliable MVP; advanced AI features remain modular. |

### Document Reading Guide
- **Chapters 1–4**: Establish the problem, goals, scope, stakeholders, and requirements.
- **Chapters 5–8**: Define functional modules, AI capabilities, architecture, and data design.
- **Chapters 9–13**: Cover APIs, security, UI/UX, testing, deployment, and project management.
- **Chapters 14–17**: Provide academic evaluation material, risks, future enhancements, and references.

> [!IMPORTANT]
> **SCOPE PRINCIPLE**  
> The project should prioritize a small number of deeply implemented workflows over a large number of superficial screens. Every AI feature must have a clear user benefit, traceable data source, and human-review path where decisions can affect students.

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Introduction and Background](#2-introduction-and-background)
3. [Problem Statement and Opportunity](#3-problem-statement-and-opportunity)
4. [Aim, Objectives and Success Criteria](#4-aim-objectives-and-success-criteria)
5. [Scope, Stakeholders and Assumptions](#5-scope-stakeholders-and-assumptions)
6. [System Modules and Functional Specification](#6-system-modules-and-functional-specification)
7. [AI Capabilities and Responsible AI Design](#7-ai-capabilities-and-responsible-ai-design)
8. [System Architecture and Technical Design](#8-system-architecture-and-technical-design)
9. [Database Design](#9-database-design)
10. [API and Integration Specification](#10-api-and-integration-specification)
11. [User Experience and Interface Design](#11-user-experience-and-interface-design)
12. [Security, Privacy and Governance](#12-security-privacy-and-governance)
13. [Testing and Quality Assurance](#13-testing-and-quality-assurance)
14. [Deployment and Operations](#14-deployment-and-operations)
15. [Project Plan and Milestones](#15-project-plan-and-milestones)
16. [Risk Management and Contingency Planning](#16-risk-management-and-contingency-planning)
17. [Evaluation, Demonstration and FYP Defense](#17-evaluation-demonstration-and-fyp-defense)
18. [Future Roadmap](#18-future-roadmap)
19. [Conclusion](#19-conclusion)
20. [References and Technical Resources](#20-references-and-technical-resources)
- [Appendix A - Suggested Repository Structure](#appendix-a---suggested-repository-structure)
- [Appendix B - Recommended First Build Order](#appendix-b---recommended-first-build-order)
- [Appendix C - Project Acceptance Checklist](#appendix-c---project-acceptance-checklist)

---

## 1. Executive Summary
UniSmart AI is a web-based university management and decision-support platform designed to bring fragmented academic and administrative workflows into one secure, role-based system. The platform is centered on four user groups: **students**, **teachers**, **department administrators**, and **super administrators**. It provides academic records, attendance, courses, sections, assessments, timetables, announcements, complaints, notifications, analytics, and AI-assisted workflows through a unified interface.

The innovation layer is not limited to a chatbot. UniSmart AI introduces an **AI University Copilot** capable of answering questions from authorized university data, assisting with timetable planning, generating draft assessment questions, classifying complaints, and producing early-warning insights from attendance and academic performance data. Human review and permission controls remain central so that AI output is treated as assistance rather than unquestionable institutional decisions.

The recommended implementation uses React.js for the web client, Node.js + Express.js for the core API and business logic, PostgreSQL for structured relational data, and a separate AI service for model orchestration. Because PostgreSQL is the relational database choice, the final stack is a **React + Node.js + Express.js + PostgreSQL + AI** architecture rather than a literal MERN stack. WebSockets provide real-time notifications and live status updates. This architecture keeps the primary application predictable and testable while allowing AI capabilities to evolve independently.

### Expected Outcome
- A working university portal with role-specific dashboards and protected workflows.
- A normalized PostgreSQL database supporting academic, administrative, and communication data.
- A documented Node.js + Express.js REST API with validation, authorization, logging, and tests.
- An AI layer with grounded question answering and selected predictive/generative services.
- A deployable production-style application with monitoring, error handling, and backup strategy.
- A measurable FYP evaluation based on usability, correctness, response time, security, and AI usefulness.

> [!NOTE]
> **SUCCESS DEFINITION**  
> A successful FYP is not the number of features. It is the ability to demonstrate an end-to-end university workflow that is secure, explainable, testable, and useful:  
> **login → authorized action → database update → notification/analytics → AI-assisted insight where appropriate.**

---

## 2. Introduction and Background
Universities operate many interconnected processes: student enrollment, course delivery, attendance, assessment, examinations, teacher workloads, schedules, complaints, announcements, and academic reporting. When these processes are spread across paper forms, spreadsheets, messaging groups, or isolated software tools, users spend time searching for information and administrators spend time reconciling records.

A modern management system should therefore do more than store records. It should connect the workflows that create and consume those records. For example, an attendance record should not only appear on a student screen; it can also trigger a threshold notification, update an analytics view, and become an input to a risk-assessment model. A complaint should not only be submitted; it can be categorized, routed, tracked against a deadline, and analyzed for recurring issues.

Artificial intelligence creates an additional opportunity: users can interact with institutional information through natural language and receive decision support. However, university AI must operate within role permissions, use trusted data, distinguish generated content from verified records, and provide human review for consequential actions.

### 2.1 Proposed Product Vision
> [!TIP]
> **VISION**  
> Create a single digital university workspace where routine administration is automated, information is accessible through natural language, and data is converted into actionable insights without removing human accountability.

### 2.2 Core Design Principles
- **User-centered**: each role sees the tasks and information relevant to it.
- **API-first**: business rules live in the backend rather than being duplicated in the frontend.
- **Secure-by-default**: least privilege, validation, session controls, and audit trails are foundational.
- **AI-assisted, not AI-authoritative**: generated outputs require appropriate verification.
- **Observable**: important events, errors, and AI interactions are measurable and traceable.
- **Modular**: AI capabilities and university modules can evolve without rewriting the entire platform.

---

## 3. Problem Statement and Opportunity

### 3.1 Problem Statement
The project addresses the common institutional problem of fragmented university workflows. Students may need separate channels for timetables, attendance, announcements, assessments, and complaints. Teachers may duplicate records across spreadsheets and messaging platforms. Administrators may lack a unified dashboard for attendance trends, student performance, complaint resolution, and operational status. These gaps create delays, inconsistent records, avoidable manual work, and limited visibility.

### 3.2 Opportunity

| Current Pain Point | UniSmart AI Response | Measurable Indicator |
|---|---|---|
| Fragmented information | Centralized role-based portal | Fewer steps to complete common tasks |
| Manual attendance monitoring | Automated thresholds + risk insights | Reduction in manual monitoring effort |
| Timetable conflicts | Constraint-based timetable assistant | Conflict count before/after optimization |
| Repeated student queries | Grounded AI University Copilot | Answer usefulness / resolution rate |
| Unstructured complaints | AI classification + routing | Correct-category and routing rate |
| Limited institutional insight | Analytics dashboards + alerts | Time required to identify risk patterns |
| Weak traceability | Audit logs | Percentage of sensitive actions logged |

### 3.3 Research / Engineering Challenge
The engineering challenge is to combine transactional software with AI capabilities without sacrificing correctness. CRUD workflows are deterministic; AI outputs are probabilistic. The system therefore separates authoritative records from generated suggestions, uses permissions before retrieval, validates actions on the Node.js/Express backend, and records important AI interactions for review.

---

## 4. Aim, Objectives and Success Criteria

### 4.1 Aim
To design and implement an AI-powered university management platform that centralizes academic and administrative workflows, improves access to institutional information, and provides responsible AI-assisted automation and decision support.

### 4.2 SMART-Oriented Objectives

| ID | Objective | Implementation Outcome |
|---|---|---|
| **O1** | Build secure identity and role management | Deliver login, session/token controls, RBAC, protected routes, and audit logging. |
| **O2** | Centralize academic operations | Implement students, teachers, departments, programs, courses, sections, attendance, assessments, exams, and results. |
| **O3** | Improve communication | Implement announcements, notifications, complaints, status updates, and real-time events. |
| **O4** | Add AI assistance | Implement grounded Q&A, question generation, complaint classification, and one predictive/optimization capability. |
| **O5** | Provide analytics | Create dashboards for attendance, academic performance, operational issues, and system usage. |
| **O6** | Validate quality | Complete unit, integration, API, security, usability, and AI evaluation tests. |
| **O7** | Deploy professionally | Deploy frontend, backend, database, and AI components with environment configuration, backups, and monitoring. |

### 4.3 Success Criteria
- All protected modules enforce server-side authorization; UI hiding alone is never treated as security.
- Core student and teacher workflows complete successfully under expected validation rules.
- Database constraints prevent duplicate and inconsistent academic records.
- AI assistant responses are grounded in approved institutional sources for knowledge questions.
- AI-generated questions are saved only after teacher review/approval.
- Analytics and risk scores clearly label predictions as estimates rather than facts.
- Critical endpoints have automated tests and representative security cases.
- The final demo can show at least one complete student, teacher, admin, and AI workflow.

---

## 5. Scope, Stakeholders and Assumptions

### 5.1 In Scope
- Authentication, authorization, user profiles, and role-based dashboards.
- University structure: faculties, departments, programs, courses, sections, rooms.
- Student records, teacher records, enrollments, course registrations.
- Attendance recording, attendance summaries, threshold notifications.
- Assignments, quizzes/question bank, examination records, results.
- Timetable management plus conflict detection and optimization assistance.
- Announcements, notifications, complaints, and status tracking.
- Analytics dashboards and exportable reports.
- AI University Copilot with permission-aware retrieval from approved data.
- AI draft question generation, complaint classification, and selected prediction/optimization.
- Audit logging, monitoring, testing, deployment, and documentation.

### 5.2 Out of Scope for MVP
- Direct integration with national identity systems or government databases.
- Autonomous grading of high-stakes examinations without teacher review.
- AI making final disciplinary, admission, scholarship, or academic decisions.
- Full biometric attendance unless a separate approved hardware/integration scope is created.
- Complete financial ERP, payroll, hostel, transport, or procurement management.
- Production-scale model training from private student data during the FYP.

### 5.3 Stakeholders

| Stakeholder | Needs | Influence |
|---|---|---|
| **Students** | Fast access to timetable, attendance, assessments, results, announcements, complaints, AI help. | High |
| **Teachers** | Efficient attendance, assessments, course management, student insights, question drafting. | High |
| **Department Admins** | Operational control, scheduling, reporting, complaints, analytics. | High |
| **University Admin** | Cross-department visibility, governance, audit, system oversight. | High |
| **FYP Supervisor** | Clear requirements, architecture, measurable progress, defensible engineering choices. | High |
| **System Operator** | Reliable deployment, backups, logs, maintenance, monitoring. | Medium |

### 5.4 Assumptions
- University users have unique accounts and approved role assignments.
- Academic policies such as attendance thresholds are configurable rather than hard-coded where practical.
- AI model availability is treated as an external dependency and must have graceful failure behavior.
- Institutional data used for the demo is synthetic or formally authorized for academic use.

---

## 6. System Modules and Functional Specification

### 6.1 Identity and Access Management
**Purpose**: provide secure authentication and authorization for all roles. Core functions include registration/invitation, login, logout/session invalidation, password reset, profile management, role assignment, permission checks, and audit events.

| Function | Actor | Key Rules |
|---|---|---|
| Login | All users | Validate credentials; issue short-lived access token and refresh mechanism; log security event. |
| Role assignment | Super Admin | Only authorized admins can assign roles; changes are audited. |
| Protected route | All users | Frontend may hide routes, but backend must enforce permissions on every sensitive endpoint. |
| Password reset | All users | Use time-limited reset tokens; never store plaintext passwords. |
| Audit log | Admins/system | Record actor, action, entity, timestamp, and relevant request metadata. |

### 6.2 Student Management
- Student profile and program information.
- Enrollment and section assignment.
- Attendance summary by course.
- Assignments, quizzes, exam schedule, and results.
- Notifications and announcements.
- Complaint submission and tracking.
- AI assistant access based on student permissions.

### 6.3 Teacher Management
- Teacher profile and department assignment.
- Assigned courses and sections.
- Attendance recording/editing with audit history.
- Assignment/quiz creation and marking.
- Question-bank assistance with AI draft generation.
- Student performance analytics for assigned courses.
- Announcements and targeted notifications.

### 6.4 University Administration
- Manage departments, programs, courses, rooms, academic sessions, sections, and users.
- Generate and review timetables.
- Monitor complaints and operational issues.
- View cross-course and cross-department analytics according to permission level.
- Review audit logs and system health indicators.

### 6.5 Attendance Module
Teachers record attendance per scheduled class. The system calculates course-level attendance and applies configurable thresholds. Student views are read-only; teachers can modify records only for their assigned courses/sections; corrections create audit entries.

### 6.6 Assessment and Examination Module
- Assignment creation and submission tracking.
- Quiz/question-bank management.
- Exam schedule and room assignment.
- Marks entry with validation and audit trail.
- Result calculation using configurable grading rules.
- Teacher review before publication to students.

### 6.7 Timetable Module
The timetable engine represents timeslots, rooms, teacher availability, sections, and course requirements as constraints. The MVP should at minimum detect hard conflicts and generate a ranked set of feasible suggestions. A later enhancement can use a formal constraint-solving/optimization library behind the Node.js/Express service.

### 6.8 Complaint and Service Desk Module
- Submit complaint with category, description, optional evidence, and location/context where appropriate.
- AI suggests category and priority; user/admin can override.
- Route to responsible department queue.
- Track status: `Open -> Assigned -> In Progress -> Resolved -> Closed`.
- Capture resolution notes and requester feedback.
- Aggregate recurring complaint categories for administrators.

### 6.9 Notification and Communication Module
- In-app notifications.
- Real-time updates through WebSockets.
- Announcements targeted by role, department, program, course, or section.
- Read/unread tracking and notification preferences.

---

## 7. AI Capabilities and Responsible AI Design

### 7.1 AI Capability Map

| Capability | Input | Output | Human Control | Priority |
|---|---|---|---|---|
| **University Copilot** | Authorized university data + user question | Grounded natural-language answer + sources/context | User verifies; backend controls retrieval permissions | **P0** |
| **Question Generator** | Course/topic/difficulty/type | Draft questions + answers/explanations | Teacher must approve before publication | **P0** |
| **Complaint Classifier** | Complaint text + metadata | Category, priority, routing suggestion | Admin can edit/override | **P1** |
| **Attendance Risk** | Attendance + authorized academic features | Risk band + contributing factors | Advisory only; no automatic punitive action | **P1** |
| **Performance Insight** | Course results + trends | Summary and early-warning insight | Teacher/admin review required | **P1** |
| **Timetable Assistant** | Sections + rooms + availability + constraints | Candidate schedules + conflict report | Admin approves final schedule | **P1** |

### 7.2 AI University Copilot
The Copilot should use retrieval-augmented generation (RAG) or an equivalent grounded approach for institutional knowledge. Instead of asking a general model to guess university policies, the system retrieves approved documents or structured records relevant to the question and generates an answer from that context. The final response should clearly distinguish retrieved facts from generated guidance.

### 7.3 Permission-Aware Retrieval
A critical architecture rule is that the AI service must never become a shortcut around authorization. The Node.js/Express backend determines what the current user is allowed to access before any document or database content is placed into the AI prompt. For example, a student may retrieve their own attendance but not another student’s private academic record; a teacher may retrieve data for assigned sections but not unrestricted institutional data.

### 7.4 AI Prompting Pattern
Recommended prompt structure:
```
System Policy -> Role/Permission Summary -> Retrieved Context -> User Question -> Response Constraints
```
The response should be concise, avoid fabricating missing facts, state when information is unavailable, and cite or name the institutional source where the implementation supports it.

### 7.5 AI Evaluation

| Metric | Definition | Target Direction |
|---|---|---|
| **Groundedness** | Percentage of factual answer content supported by retrieved context | Higher |
| **Task success** | Percentage of evaluated prompts that satisfy the intended user task | Higher |
| **False-answer rate** | Rate of confident answers unsupported by authorized data | Lower |
| **Human acceptance** | Reviewer rating of generated questions/classifications | Higher |
| **Latency** | Time from request to useful response | Lower |
| **Permission safety** | Unauthorized data exposure in adversarial tests | Zero tolerance |

> [!CAUTION]
> **AI SAFETY RULE**  
> No AI feature should silently change a student record, publish grades, impose a disciplinary action, or disclose private information. High-impact actions remain deterministic and human-approved.

---

## 8. System Architecture and Technical Design

### 8.1 Logical Architecture
The recommended architecture separates presentation, business logic, data, and AI services. This allows the Node.js/Express backend to remain the authoritative policy engine while the AI layer handles natural-language or model-based tasks.

```
Browser / React Client
       │
       │ HTTPS / JSON / WebSocket
       ▼
Node.js + Express.js API Gateway + Business Services
       │      │      │      │
       │      │      │      └─► Notification / WebSocket Hub
       │      │      └────────► Audit / Logging
       │      └───────────────► PostgreSQL (Authoritative Relational Store)
       └──────────────────────► AI Orchestrator
                                     │
                                     ├─► LLM Provider / Model
                                     └─► Retrieval Store / Embeddings
```

### 8.2 Frontend Architecture

| Layer | Recommended Responsibility |
|---|---|
| **Pages** | Route-level screens such as Student Dashboard, Teacher Course, Admin Analytics. |
| **Components** | Reusable UI elements, forms, tables, dialogs, cards, charts. |
| **Hooks** | Data fetching, auth state, WebSocket events, local UI behavior. |
| **API Client** | Centralized Axios/fetch wrapper, headers, error mapping, token handling. |
| **State/Data** | TanStack Query for server state; lightweight local state for UI interactions. |
| **Validation** | Schema validation for form inputs and API payloads. |
| **Routing** | Role-aware protected routes and route guards. |

### 8.3 Node.js + Express.js Backend Structure
Suggested package organization:
```
src/server.js
src/config/
src/middleware/
src/routes/
src/controllers/
src/services/
src/repositories/
src/models/
src/modules/auth/
src/modules/users/
src/modules/university/
src/modules/academics/
src/modules/attendance/
src/modules/assessments/
src/modules/exams/
src/modules/timetable/
src/modules/complaints/
src/modules/notifications/
src/modules/analytics/
src/modules/ai/
src/modules/audit/
```

### 8.4 Backend Design Rules
- Handlers/controllers parse requests and return responses; business rules live in services.
- Repositories isolate database access from business logic.
- DTOs prevent direct exposure of database structures.
- Validation runs before business operations.
- Transactions are used for multi-step writes that must remain consistent.
- Every privileged endpoint has explicit authorization checks.
- Structured logs carry request IDs for tracing.

### 8.5 Real-Time Architecture
Use WebSockets for notification and live-status events. The server should authenticate the connection, associate it with a user/session, and publish only events that the recipient is authorized to receive. The database remains the source of truth; WebSocket messages are delivery mechanisms, not authoritative records.

### 8.6 AI Service Boundary
The AI component should be a separate service, preferably a small Python FastAPI application. The service accepts a narrow contract from the Node.js/Express backend, such as: `generate_question`, `classify_complaint`, `answer_grounded_query`, or `score_risk`. The Node.js/Express backend remains responsible for authentication, permission checks, persistence, and final action authorization.

### 8.7 Recommended Request Flow: AI Assistant
1. User submits a question.
2. React sends an authenticated request to Node.js + Express.js.
3. Node.js + Express.js validates identity and checks permissions.
4. Node.js + Express.js retrieves permitted records/documents.
5. Node.js + Express.js sends only permitted context to AI service.
6. AI service generates a response under defined safety instructions.
7. Node.js + Express.js validates the response envelope and logs the interaction metadata.
8. React displays the response with confidence/source cues where available.

---

## 9. Database Design

### 9.1 Core Entities

| Entity | Purpose | Key Relationships |
|---|---|---|
| `users` | Authentication and common identity | roles, profiles, audit logs |
| `students` | Student-specific academic profile | users, programs, enrollments |
| `teachers` | Teacher-specific profile | users, departments, course assignments |
| `faculties` | Top-level organizational unit | departments |
| `departments` | Academic/administrative unit | faculties, users, programs, courses |
| `programs` | Degree/program structure | departments, students, semesters |
| `courses` | Course catalog | departments, sections, prerequisites |
| `sections` | Course offering for a term | courses, teachers, students, timetable |
| `enrollments` | Student-section membership | students, sections |
| `attendance_sessions` | Scheduled class attendance event | sections, rooms, teacher |
| `attendance_records` | Per-student attendance | attendance_sessions, students |
| `assignments` | Course assignments | sections, users |
| `submissions` | Student work | assignments, students |
| `questions` | Question bank | courses/sections, creator |
| `exams` | Exam schedule | sections, rooms |
| `results` | Marks/results | students, courses/exams |
| `timetable_slots` | Schedule entries | sections, rooms, teachers |
| `complaints` | Service request/complaint | users, departments, status history |
| `notifications` | User notifications | users, entities |
| `ai_conversations` | AI session metadata | users |
| `ai_messages` | User/assistant messages metadata | ai_conversations |
| `audit_logs` | Security and action trail | users + target entity |

### 9.2 Example Relational Relationships
```
Users 1 ──────── 1 Students / Teachers
Faculty 1 ────── N Departments
Department 1 ─── N Programs
Department 1 ─── N Courses
Course 1 ─────── N Sections
Section N ────── N Students via Enrollments
Section 1 ────── N Attendance Sessions
Attendance Session 1 ─── N Attendance Records
Section 1 ────── N Assignments / Exams / Timetable Slots
User 1 ───────── N Complaints / Notifications / Audit Logs
AI Conversation 1 ────── N AI Messages
```

### 9.3 Data Integrity Rules
- Unique constraints for institutional identifiers and email addresses as appropriate.
- Foreign keys for relationships; avoid orphan records.
- Check constraints for valid score/attendance ranges.
- Composite uniqueness for one attendance record per student per session.
- Soft deletion only where audit/history requires retention; otherwise use explicit archival states.
- `created_at`, `updated_at` timestamps on mutable business entities.

### 9.4 Indexing Strategy
Index common lookups: user email, role, student registration identifier, teacher identifier, course code, section term, attendance session date, complaint status, notification recipient, and audit event timestamp. Indexes should be driven by measured query patterns rather than added indiscriminately.

---

## 10. API and Integration Specification

### 10.1 REST Conventions
- Use nouns for resources: `/api/v1/students`, `/api/v1/courses`, `/api/v1/attendance`.
- Use HTTP methods consistently: `GET`, `POST`, `PATCH`, `DELETE` where appropriate.
- Return consistent JSON envelopes for success and errors.
- Use pagination/filtering on list endpoints.
- Use explicit validation errors with field-level messages.
- Version public API contracts, e.g., `/api/v1/...`.

### 10.2 Endpoint Catalog

| Area | Endpoint Examples | Access |
|---|---|---|
| **Auth** | `POST /api/v1/auth/login`<br>`POST /api/v1/auth/refresh`<br>`POST /api/v1/auth/logout` | Public / authenticated |
| **Users** | `GET /api/v1/users/me`<br>`PATCH /api/v1/users/me` | Authenticated |
| **Students** | `GET /api/v1/students`<br>`GET /api/v1/students/{id}` | Admin / scoped staff |
| **Courses** | `GET /api/v1/courses`<br>`POST /api/v1/courses` | Admin |
| **Sections** | `GET /api/v1/sections`<br>`POST /api/v1/sections` | Admin / Teacher scoped |
| **Attendance** | `POST /api/v1/attendance/sessions`<br>`POST /api/v1/attendance/records` | Teacher scoped |
| **Assessments** | `POST /api/v1/assignments`<br>`POST /api/v1/submissions` | Teacher / Student scoped |
| **Exams** | `GET /api/v1/exams`<br>`POST /api/v1/exams` | Admin / Teacher |
| **Timetable** | `GET /api/v1/timetable`<br>`POST /api/v1/timetable/generate` | Admin |
| **Complaints** | `POST /api/v1/complaints`<br>`PATCH /api/v1/complaints/{id}` | User / Admin scoped |
| **Notifications** | `GET /api/v1/notifications`<br>`PATCH /api/v1/notifications/{id}/read` | Authenticated |
| **Analytics** | `GET /api/v1/analytics/attendance`<br>`GET /api/v1/analytics/performance` | Scoped admin / teacher |
| **AI** | `POST /api/v1/ai/chat`<br>`POST /api/v1/ai/question-draft`<br>`POST /api/v1/ai/classify-complaint` | Permission-aware |

### 10.3 Standard Response Envelope

**Success**:
```json
{
  "success": true,
  "data": { },
  "meta": { "requestId": "req_abc123" }
}
```

**Error**:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters provided.",
    "fields": {
      "email": "Email address format is invalid"
    }
  },
  "meta": { "requestId": "req_abc123" }
}
```

### 10.4 API Security Controls
- JWT / session validation middleware.
- Role and permission middleware.
- Object-level authorization checks to prevent IDOR-style access.
- Request body and query validation.
- Rate limiting for authentication and AI endpoints.
- Input size limits and file upload controls.
- CORS restricted to approved frontend origins.
- Consistent security headers and HTTPS in deployment.

---

## 11. User Experience and Interface Design

### 11.1 Design Language
Recommended visual direction: **professional university SaaS**, not a generic template. Use a calm navy/green/white palette, readable typography, generous spacing, clear data tables, accessible forms, and restrained animation. Mobile layouts should support the essential student workflows even if administration screens are desktop-first.

### 11.2 Navigation by Role

| Student | Teacher | Department Admin | Super Admin |
|---|---|---|---|
| Dashboard | Dashboard | Dashboard | University Overview |
| My Courses | My Courses | Students | Departments |
| Timetable | Attendance | Teachers | Users & Roles |
| Attendance | Assignments | Courses & Sections | Audit & Governance |
| Assessments | Exams/Results | Timetable | Analytics |
| Complaints | Students | Complaints | System Health |
| AI Copilot | AI Copilot | AI Tools | AI Governance |
| Notifications | Announcements | Reports | Configuration |

### 11.3 Key Screens
- Landing/Login screen.
- Role-specific dashboard.
- Course/section management.
- Attendance screen with quick marking and summary.
- Student academic profile.
- Exam/timetable calendar.
- Complaint submission and tracking.
- AI Copilot chat interface with source/context panel where possible.
- Admin analytics with filters and export actions.
- Audit log and system health view for authorized administrators.

### 11.4 Accessibility and Usability
- Keyboard-accessible navigation and forms.
- Visible focus states.
- Color should not be the sole indicator of status.
- Readable contrast and scalable text.
- Clear validation and error messages.
- Confirmation dialogs only for genuinely destructive/high-impact actions.
- Loading, empty, and error states for every data-driven screen.

---

## 12. Security, Privacy and Governance

### 12.1 Security Model
UniSmart AI handles sensitive academic and administrative information. Security must be implemented as layered controls rather than one feature. The core model is:  
**identity → authorization → validation → secure data access → auditability → monitoring.**

### 12.2 Authentication
- Passwords stored using a strong password hashing algorithm (`bcrypt`).
- Short-lived access tokens plus secure refresh/session handling.
- Password reset tokens are one-time and time-limited.
- Optional email verification and multi-factor authentication can be added as extensions.
- Logout invalidates active refresh/session state where applicable.

### 12.3 Authorization

| Role | Typical Access Boundary |
|---|---|
| **Student** | Own profile, own academic records, enrolled courses, allowed services. |
| **Teacher** | Own profile, assigned courses/sections, permitted student data for teaching responsibilities. |
| **Department Admin** | Department-level operational data and workflows. |
| **Super Admin** | University-wide administration, configuration, governance, and audit visibility. |

### 12.4 Privacy and Data Governance
- Collect only information required for a defined feature.
- Separate operational data from AI interaction metadata where practical.
- Do not send unauthorized student records to an external model provider.
- Provide retention rules for logs, submissions, and AI conversations.
- Use synthetic/anonymized data in development and demos.
- Document which AI providers receive data, what fields are sent, and how retention is handled.

### 12.5 Auditability
Audit logs should capture security-sensitive or high-impact events such as login failures, role changes, marks changes, attendance corrections, timetable approvals, complaint status changes, and administrative configuration changes. AI actions that influence workflows should also record actor, feature, timestamp, and decision/approval status without unnecessarily storing private prompt content.

---

## 13. Testing and Quality Assurance

### 13.1 Test Levels

| Level | Examples | Goal |
|---|---|---|
| **Unit** | Attendance calculation, permissions, grading rules, validation | Verify individual logic |
| **Integration** | Node.js/Express service + PostgreSQL, auth flow, notifications | Verify components work together |
| **API** | Endpoint status codes, payloads, auth boundaries | Verify contracts |
| **E2E** | Student enrollment → attendance → notification → AI insight | Verify real workflows |
| **Security** | Broken access control, invalid tokens, rate limits, injection inputs | Prevent unauthorized behavior |
| **Usability** | Task completion by representative users | Measure ease of use |
| **AI evaluation** | Groundedness, task success, unsafe disclosure cases | Measure AI usefulness and safety |

### 13.2 Representative Acceptance Tests
- **TC-01**: Student login succeeds with valid credentials and fails safely with invalid credentials.
- **TC-02**: Student cannot access another student’s private academic endpoint even by changing an ID in the URL.
- **TC-03**: Teacher can mark attendance only for assigned sections.
- **TC-04**: Duplicate attendance record for the same student/session is rejected.
- **TC-05**: Attendance threshold notification is created when configured rule is triggered.
- **TC-06**: Admin timetable generation returns a schedule with no hard conflicts under the given constraints.
- **TC-07**: AI Copilot refuses or limits a question requesting unauthorized student information.
- **TC-08**: AI-generated assessment questions remain in draft until teacher approval.
- **TC-09**: Complaint classifier result can be manually corrected by authorized staff.
- **TC-10**: Audit log is written for grade/attendance corrections and role changes.
- **TC-11**: WebSocket notification is delivered only to the intended authorized recipient.
- **TC-12**: Application recovers gracefully when the AI service is unavailable.

### 13.3 Definition of Done
- Feature meets acceptance criteria.
- Validation and authorization are implemented.
- Automated tests cover critical paths.
- Error/loading/empty states exist.
- Audit requirements are addressed where applicable.
- Documentation is updated.
- No known critical security defects remain.

---

## 14. Deployment and Operations

### 14.1 Recommended Deployment Topology
- **Frontend**: Vercel or equivalent static/edge hosting.
- **Node.js + Express.js API**: Render, Railway, Fly.io, or a comparable container/PaaS platform.
- **PostgreSQL**: Managed PostgreSQL such as Supabase, Neon, or a managed cloud database.
- **AI Service**: Separate container/service with restricted network access.
- **Object Storage**: S3-compatible storage for approved files/evidence.
- **Monitoring**: Structured logs + application error monitoring + uptime checks.

### 14.2 Environments

| Environment | Purpose | Data |
|---|---|---|
| **Development** | Local coding and rapid testing | Synthetic / local data |
| **Staging** | Deployment rehearsal and integration testing | Synthetic or masked data |
| **Production/Demo** | Final presentation and realistic demonstration | Approved synthetic/demo dataset |

### 14.3 Configuration and Secrets
- Keep secrets out of source control.
- Use environment variables or a managed secret store.
- Separate database credentials and API keys by environment.
- Rotate compromised credentials immediately.
- Never place model provider keys in React client code.

### 14.4 Backup and Recovery
- Use automated database backups where provided by the managed database.
- Document restore steps and test them before final submission.
- Keep application configuration reproducible through version control.
- Export critical FYP demo data in a controlled, non-sensitive format.

### 14.5 Observability
- Request ID on each API request.
- Structured JSON logs for server events.
- Error tracking for unhandled exceptions.
- Basic API latency and error metrics.
- AI service latency, failure rate, and token/cost metrics where applicable.
- Health endpoint for deployment checks.

---

## 15. Project Plan and Milestones

### 15.1 Suggested 20-Week Schedule

| Weeks | Phase | Deliverables |
|---|---|---|
| **1–2** | Discovery & Requirements | Problem definition, stakeholders, use cases, SRS baseline |
| **3** | Architecture & UX | ERD, API plan, UI wireframes, security model |
| **4–5** | Foundation | React app, Node.js/Express service, PostgreSQL, auth/RBAC |
| **6–8** | Academic Core | Students, teachers, departments, courses, sections, enrollments |
| **9–10** | Attendance & Assessments | Attendance, assignments, quizzes, results |
| **11** | Timetable & Rooms | Schedules, conflict detection, admin workflow |
| **12** | Complaints & Notifications | Service desk, WebSockets, announcements |
| **13–15** | AI Layer | Copilot, question generation, classifier, selected analytics/prediction |
| **16** | Analytics & Reports | Dashboards, filters, exports |
| **17** | Security & QA | Pen-testing-style checks, performance, bug fixing |
| **18** | Deployment | Staging, backups, monitoring, final demo dataset |
| **19** | Documentation | Final report, diagrams, user manual, technical manual |
| **20** | Defense Preparation | Presentation, live demo script, viva questions, contingency demo |

### 15.2 Weekly Engineering Rhythm
- **Day 1**: Requirements and task breakdown.
- **Days 2–4**: Implementation.
- **Day 5**: Testing, documentation, and demo checkpoint.
- **End of week**: Update risks, backlog, and architecture notes.

### 15.3 MVP Priority

#### P0 (MUST HAVE)
Authentication/RBAC, university structure, students/teachers/courses, sections/enrollment, attendance, assessments/results, complaints, notifications, analytics basics, AI Copilot, teacher-reviewed question generation, audit logs.

#### P1 (SHOULD HAVE)
Timetable optimization, complaint classification, attendance risk, advanced reports, file evidence, richer AI retrieval.

#### P2 (NICE TO HAVE)
Mobile PWA, multilingual assistant, advanced recommendation engine, calendar sync, email/SMS provider integrations.

---

## 16. Risk Management and Contingency Planning

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **AI provider outage** | High | Medium | Graceful fallback; core university features work without AI. |
| **Model hallucination** | High | Medium | Grounded retrieval, prompt constraints, citations/context, human review. |
| **Unauthorized data exposure** | Very High | Low/Medium | Server-side RBAC, object-level authorization, adversarial tests, minimum-data retrieval. |
| **Scope creep** | High | High | P0/P1/P2 prioritization; freeze MVP before polishing. |
| **Database inconsistency** | High | Medium | Constraints, transactions, integration tests, backups. |
| **Deployment instability** | Medium | Medium | Staging environment, health checks, reproducible configuration. |
| **Performance bottlenecks** | Medium | Medium | Pagination, indexes, caching where measured, load testing. |
| **Insufficient FYP time** | High | Medium | Build core first; make advanced AI modular and optional. |
| **AI cost exceeds budget** | Medium | Medium | Limit context, caching, smaller models for classification, usage quotas. |
| **Poor user adoption** | Medium | Medium | Task-focused UX, pilot feedback, reduce unnecessary screens. |

### 16.1 Contingency Strategy
If advanced AI features prove unreliable, the project still qualifies as a strong software engineering FYP because the core platform remains complete. The AI scope can be reduced to grounded Q&A, question drafting, and deterministic rule-based analytics, while preserving the architecture for future model improvements.

---

## 17. Evaluation, Demonstration and FYP Defense

### 17.1 Suggested Evaluation Categories

| Category | Suggested Weight |
|---|---|
| Requirements coverage | 15% |
| Software architecture and code quality | 15% |
| Functionality and correctness | 20% |
| AI usefulness and safety | 15% |
| Security and privacy | 10% |
| Usability/UI | 10% |
| Testing and evidence | 5% |
| Documentation and presentation | 10% |

> *Note: These weights are a project-planning suggestion, not an institutional grading policy. Adjust them to the rubric provided by the supervisor or department.*

### 17.2 Final Demonstration Storyboard
1. **Student logs in** and sees timetable, attendance, upcoming assessment, and notifications.
2. **Teacher logs in**, opens a course, marks attendance, and posts an announcement.
3. **Attendance rule triggers** a student notification and updates the dashboard.
4. **Teacher asks the AI Copilot** for an explanation of a course policy or permitted student insight.
5. **Teacher requests draft quiz questions**; AI generates drafts; teacher approves selected questions.
6. **Student submits a complaint**; AI suggests category/priority; admin reviews routing.
7. **Admin opens analytics and timetable tools**, resolves a conflict, and approves the final schedule.
8. **Demonstrate audit log entries** and security boundaries.
9. **Intentionally disable AI service** and show that core university workflows remain operational.

### 17.3 Likely Viva Questions
1. **Why did you choose Node.js + Express.js for the backend?**  
   *Event-driven non-blocking I/O ideal for concurrent university portal requests and WebSocket connections; unified JavaScript language ecosystem with React.*
2. **Why was PostgreSQL selected for university records?**  
   *PostgreSQL guarantees ACID compliance, multi-table foreign key constraints, composite uniqueness (e.g. one attendance record per student per session), and strict data integrity which NoSQL cannot inherently enforce.*
3. **How does your RBAC system prevent unauthorized access?**  
   *Server-side middleware verifies decoded JWT claims and queries role-permission mappings. Client-side route hiding is strictly decorative; every protected API endpoint validates permissions.*
4. **How do you prevent the AI from seeing data the user cannot access?**  
   *Permission-aware retrieval: the Node.js backend retrieves only records authorized for the current user before sending them to the AI context. The AI model has no direct unauthenticated database access.*
5. **What happens when the AI gives an incorrect answer?**  
   *The system relies on grounded RAG citations, user verification cues, and explicit low-temperature constraints. All high-impact actions (grades, attendance, disciplinary actions) require deterministic human approval.*
6. **How do you evaluate AI performance?**  
   *Through groundedness, task success rate, false-answer rate, human acceptance ratings, response latency, and zero-tolerance permission safety tests.*
7. **Why is a separate AI service used?**  
   *Decoupling python AI microservices (FastAPI + LangChain/ChromaDB) from Node.js core business logic ensures that slow or crashing AI pipelines never take down core university management features.*
8. **How do you handle timetable conflicts?**  
   *Constraint evaluation: room availability, teacher slot collisions, and section enrollment clashes are detected before schedule persistence, producing ranked conflict-free options.*
9. **How do transactions and database constraints protect academic data?**  
   *Multi-step operations (like attendance submission and grade finalization) execute in database transactions (`BEGIN ... COMMIT`) to prevent partial or orphan state writes.*
10. **How would you scale the system if the university had many concurrent users?**  
    *Stateless Node.js backend instances behind a reverse proxy/load balancer, PostgreSQL connection pooling (`pgPool`), database read replicas, and Redis caching for read-heavy public schedules.*
11. **What is your fallback when the AI provider is unavailable?**  
    *Circuit breakers and timeout handlers return a clean fallback response; all transactional workflows (attendance, grading, registration) continue operating seamlessly.*
12. **Which feature demonstrates the strongest research/engineering contribution?**  
    *The integration of permission-aware retrieval and human-governed AI assistance with an enterprise-grade transactional academic ERP.*

### 17.4 Strong Defense Positioning
> [!IMPORTANT]
> **DEFENSE MESSAGE**  
> The contribution is the integration of a secure university information system with permission-aware AI decision support. The system keeps authoritative institutional records deterministic, while AI is isolated as an assistive layer with explicit controls, evaluation metrics, and human approval.

---

## 18. Future Roadmap

### 18.1 Post-FYP Enhancements
- Native mobile applications or PWA with offline-friendly student workflows.
- Multilingual AI assistant for English/Urdu and regional language support, subject to quality evaluation.
- Advanced recommendation engine for courses and learning resources.
- Calendar and email integrations.
- Document ingestion pipeline for official policies, handbooks, syllabi, and notices.
- Federated or privacy-preserving analytics where appropriate.
- More advanced timetable optimization using formal constraint solvers.
- Institution-wide identity federation and single sign-on.
- Fine-grained data governance and retention automation.
- Model evaluation dashboard for prompt versions, groundedness, latency, and safety incidents.

### 18.2 Research Extensions
- Compare rule-based versus ML-based attendance-risk prediction.
- Measure RAG against non-grounded prompting for university policy questions.
- Study explanation quality and human trust in AI-generated academic insights.
- Evaluate timetable optimization algorithms under increasingly complex constraints.
- Develop an institution-specific AI evaluation benchmark using synthetic university tasks.

---

## 19. Conclusion
UniSmart AI is designed as a serious full-stack FYP rather than a collection of disconnected dashboards. Its foundation is a secure university management system built with React, Node.js, Express.js, and PostgreSQL. On top of that foundation, AI services provide natural-language access and targeted automation while preserving permission boundaries, human review, and institutional accountability.

The architecture deliberately separates deterministic business logic from probabilistic AI behavior. This gives the project a strong academic narrative: software engineering quality, data modeling, API design, real-time systems, security, and AI engineering all contribute to one coherent product. The project is also modular enough to be delivered incrementally, protecting the FYP timeline while leaving room for advanced features.

The recommended execution strategy is to finish the P0 core platform first, integrate AI through narrow and testable service contracts, then validate the complete solution against usability, correctness, security, and AI-specific metrics. The final defense should emphasize not only what the system can do, but why the architecture is safe, maintainable, and appropriate for a university environment.

> [!TIP]
> **FINAL RECOMMENDATION**  
> Build a dependable university system first. Then make AI genuinely useful inside it. Avoid adding AI where a simple rule is more reliable.

---

## 20. References and Technical Resources
The following are recommended primary documentation sources for implementation. The project report should use the versions and policies relevant to the selected deployment environment at the time of implementation:

- **React Documentation**: https://react.dev/
- **Node.js Documentation**: https://nodejs.org/docs/latest/api/
- **Express.js Documentation**: https://expressjs.com/
- **PostgreSQL Documentation**: https://www.postgresql.org/docs/
- **MDN Web Docs**: https://developer.mozilla.org/
- **OWASP Top 10**: https://owasp.org/www-project-top-ten/
- **OWASP API Security Project**: https://owasp.org/www-project-api-security/
- **WebSocket API (MDN)**: https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API
- **FastAPI Documentation**: https://fastapi.tiangolo.com/
- **JSON Web Tokens**: https://www.rfc-editor.org/rfc/rfc7519
- **NIST AI Risk Management Framework**: https://www.nist.gov/itl/ai-risk-management-framework
- **WCAG Overview**: https://www.w3.org/WAI/standards-guidelines/wcag/

---

## Appendix A - Suggested Repository Structure
```
unismart-ai/
├── frontend/             # React application
│   ├── src/components/
│   ├── src/pages/
│   ├── src/features/
│   ├── src/hooks/
│   ├── src/lib/
│   └── src/routes/
├── backend/              # Node.js + Express.js API
│   ├── src/server.js
│   ├── src/config/
│   ├── src/middleware/
│   ├── src/routes/
│   ├── src/controllers/
│   ├── src/services/
│   ├── src/repositories/
│   ├── src/models/
│   └── src/modules/
├── ai-service/           # AI orchestration service
│   ├── app/
│   ├── prompts/
│   ├── retrieval/
│   └── evaluation/
├── database/
│   ├── migrations/
│   └── seeds/
├── docs/
│   ├── architecture/
│   ├── api/
│   └── user-guide/
├── tests/
└── README.md
```

---

## Appendix B - Recommended First Build Order
1. **Create repositories and branch strategy.**
2. **Set up React, Node.js, Express.js, and PostgreSQL, migrations, and local environment.**
3. **Implement auth + RBAC before business modules.**
4. **Create university structure tables and seed data.**
5. **Build student/teacher dashboards with real API data.**
6. **Implement attendance + notifications.**
7. **Implement assessments/results.**
8. **Implement complaints + real-time updates.**
9. **Add analytics.**
10. **Add AI Copilot behind a feature flag.**
11. **Add teacher-reviewed question generation.**
12. **Add classifier/prediction/timetable assistance.**
13. **Complete security tests, deployment, documentation, and defense rehearsal.**

---

## Appendix C - Project Acceptance Checklist
- [x] Requirements baseline approved
- [x] ERD approved
- [x] API contract documented
- [x] RBAC tested
- [x] Core student workflow complete
- [x] Core teacher workflow complete
- [x] Admin workflow complete
- [x] Attendance calculation tested
- [x] Assessment/result flow tested
- [x] Complaint workflow tested
- [x] WebSocket notifications tested
- [x] AI grounding evaluated
- [x] AI authorization tested
- [x] Audit logging tested
- [ ] Deployment reproducible *(local scripts & Prometheus/Docker docs ready; container build check deferred outside local workspace)*
- [x] Backup/restore procedure documented
- [x] Final demo dataset prepared
- [ ] Final report and slides aligned with implementation *(master & sub-documents updated to current codebase; defense slide deck finalized separately)*

## Appendix D - Implemented Production & Verification Addendum

This addendum records the production enhancements implemented across the UniSmart AI repository beyond the initial baseline design:

1. **Database & Migration Completeness (`database/00_extensions.sql` – `22_background_jobs.sql`)**:
   - Expanded through `16_fees.sql`, `17_proctoring_and_sessions.sql`, `18_security_and_settings.sql`, `19_ai_telemetry.sql`, `20_student_profile_requests.sql`, `21_schema_gap_remediation.sql`, and `22_background_jobs.sql` (49 live PostgreSQL tables in `unismart_ai`).
2. **Real-Time Architecture & Security Hardening**:
   - WebSocket hub upgraded to `O(1)` room-indexed dispatch (`user:*`, `role:*`, `dept:*`, `section:*`, `all`) with **first-frame JWT authentication** (`4001` timeout rejection, removing `?token=` query leaks).
3. **Resilience, Asynchronous Jobs & Streaming Backups**:
   - Added `aiCircuitBreaker` (`CLOSED` / `OPEN` / `HALF_OPEN`), PostgreSQL-backed `JobQueueService` (`background_jobs`, `202 Accepted` async AI risk recalculation, `job_completed` / `job_failed` live events), streaming `.json.gz` `BackupService` (`merge` / `replace` FK-ordered restore), and OpenMetrics exposition (`GET /metrics/prometheus`).
4. **AI Streaming & Evaluation Harness**:
   - Added SSE Copilot streaming (`POST /api/v1/ai/chat/stream`), proctoring telemetry (`POST /api/v1/ai/exams/proctoring-score`), Copilot message feedback (`POST /api/v1/ai/messages/:id/feedback`), `X-Request-ID` propagation, and `eval_report_latest.json` (`9` cases, `10` corpus docs, `100.0%` groundedness, `100.0%` permission safety, `0.053 ms` deterministic offline eval avg latency).
5. **Frontend Architecture & Sovereign Oxford Design System**:
   - Completed 38 React 19 page components mapped across 44 role-scoped routes (`frontend/src/routes/app-routes.jsx`), unified **Sovereign Oxford & Burnished Teal** Light/Dark CSS variables (`frontend/src/styles/index.css`), accessible Recharts theme tokens (`chart-theme.js`), Super Admin / Dept Admin dashboard redesign, and Timetable Collision Studio (`frontend/src/features/timetable/timetable-collision-studio.jsx`) contrast alignment.
