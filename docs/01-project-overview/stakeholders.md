# Stakeholders Analysis

## 1. Stakeholder Classification Matrix

The UniSmart AI ecosystem interacts with five distinct stakeholder groups:

| Stakeholder Group | Primary Interest | Key Interaction Points | Critical Needs |
|---|---|---|---|
| **Students** | Academic progress, course resources, grievance resolution | Student Portal, Timetable, AI Copilot, Grades | Transparency, zero-latency grade views, instant policy answers |
| **Faculty / Teachers** | Teaching efficiency, grading tools, curriculum management | Teacher Portal, Attendance Roll Call, Question Generator | Fast grading, minimal administrative overhead, assessment draft generation |
| **Department Admins (HODs)**| Departmental quality, timetable clash prevention, grievance tracking | Department Dashboard, Timetable Builder, Analytics, Complaints | Early warning indicators, conflict-free scheduling, compliance reporting |
| **Super Admins / IT Staff** | System reliability, security, auditability, user governance | System Health Dashboard, Audit Logs, Role Management | Robust RBAC, tamper-proof logs, zero downtime, backup recovery |
| **Academic Evaluators / FYP Panel** | Verification of academic rigor, architecture soundness, AI ethics | Architecture docs, Codebase, Evaluation evidence, Live Demo | Modularity, verifiable test suites, human-in-the-loop AI safety |

---

## 2. Detailed Stakeholder Profiles

### 2.1 Students
- **Role in System**: End-user consumer of academic services.
- **Pain Points Solved**:
  - Elimination of uncertainty around attendance percentages before exams.
  - Elimination of long queues outside department offices to clarify academic regulations (solved via 24/7 AI Copilot).
  - Instant submission confirmations for assignments with digital timestamps.
  - Transparent grievance logging with visible resolution milestones.

### 2.2 Faculty Members (Teachers)
- **Role in System**: Academic author, evaluator, and instructor.
- **Pain Points Solved**:
  - Roll call takes less than 30 seconds per section using the bulk-attendance interface.
  - Creation of diverse exam papers takes minutes using the AI Question Generator with Bloom's Taxonomy filtering.
  - Automatic calculation of assignment averages, standard deviations, and grade distributions.

### 2.3 Heads of Department (HODs) & Program Coordinators
- **Role in System**: Department-level academic supervisor and resource manager.
- **Pain Points Solved**:
  - Immediate identification of students whose attendance or midterm scores put them at risk of failing.
  - Elimination of classroom double-booking and teacher timetable clashes via the real-time constraint engine.
  - Triage of incoming student complaints with NLP sentiment and priority tagging.

### 2.4 System Administrators & University Registrars
- **Role in System**: Enterprise governance, security officer, and system maintainer.
- **Pain Points Solved**:
  - Complete traceability of every grade modification or attendance change via immutable audit logs.
  - Role-based separation ensuring department admins cannot tamper with other departments' records.
  - Seamless disaster recovery and configuration management through containerized infrastructure.
