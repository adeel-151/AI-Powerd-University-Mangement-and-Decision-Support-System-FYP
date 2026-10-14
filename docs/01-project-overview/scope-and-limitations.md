# Scope, Stakeholders and Assumptions

This document defines the in-scope deliverables, out-of-scope boundaries, stakeholder needs, and core assumptions for **UniSmart AI**, strictly reflecting **Chapter 5 of the Master FYP Specification Document**.

---

## 1. Scope Principle
> [!IMPORTANT]
> **SCOPE PRINCIPLE**  
> The project should prioritize a small number of deeply implemented workflows over a large number of superficial screens. Every AI feature must have a clear user benefit, traceable data source, and human-review path where decisions can affect students.

---

## 2. In Scope (Master Chapter 5.1)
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

---

## 3. Out of Scope for MVP (Master Chapter 5.2)
- Direct integration with national identity systems or government databases.
- Autonomous grading of high-stakes examinations without teacher review.
- AI making final disciplinary, admission, scholarship, or academic decisions.
- Full biometric attendance unless a separate approved hardware/integration scope is created.
- Complete financial ERP, payroll, hostel, transport, or procurement management.
- Production-scale model training from private student data during the FYP.

---

## 4. Stakeholders (Master Chapter 5.3)

| Stakeholder | Needs | Influence |
|---|---|---|
| **Students** | Fast access to timetable, attendance, assessments, results, announcements, complaints, AI help. | High |
| **Teachers** | Efficient attendance, assessments, course management, student insights, question drafting. | High |
| **Department Admins** | Operational control, scheduling, reporting, complaints, analytics. | High |
| **University Admin** | Cross-department visibility, governance, audit, system oversight. | High |
| **FYP Supervisor** | Clear requirements, architecture, measurable progress, defensible engineering choices. | High |
| **System Operator** | Reliable deployment, backups, logs, maintenance, monitoring. | Medium |

---

## 5. Assumptions (Master Chapter 5.4)
- University users have unique accounts and approved role assignments.
- Academic policies such as attendance thresholds are configurable rather than hard-coded where practical.
- AI model availability is treated as an external dependency and must have graceful failure behavior.
- Institutional data used for the demo is synthetic or formally authorized for academic use.
