# Implementation Roadmap & 20-Week Project Plan

This document establishes the official project timeline, weekly engineering rhythm, and MVP priorities for **UniSmart AI**, strictly reflecting **Chapter 15 of the Master FYP Specification Document**.

---

## 1. Suggested 20-Week Schedule (Master Chapter 15.1)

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

---

## 2. Weekly Engineering Rhythm (Master Chapter 15.2)
- **Day 1**: Requirements analysis and task breakdown.
- **Days 2–4**: Implementation of targeted phase features.
- **Day 5**: Automated testing, documentation synchronization, and demo checkpoint.
- **End of Week**: Update risk register, sprint backlog, and architecture notes.

---

## 3. MVP Priority Framework (Master Chapter 15.3)

### P0 (MUST HAVE)
- Authentication and Role-Based Access Control (RBAC).
- University organizational structure (faculties, departments, programs, courses, sections, rooms).
- Student, teacher, enrollment records.
- Attendance recording and threshold calculation.
- Course assessments, grading, and examination records.
- Complaints lodging and lifecycle tracking.
- System notifications and announcements.
- Analytics basics.
- AI University Copilot with grounded institutional knowledge.
- Teacher-reviewed question draft generation.
- Immutable security audit logs.

### P1 (SHOULD HAVE)
- Timetable optimization and automated constraint conflict resolution.
- AI complaint classification and department queue routing.
- Attendance risk prediction band and early warning insights.
- Advanced exportable reports.
- File evidence attachments for complaints and assignments.
- Richer AI retrieval across syllabi and regulatory notices.

### P2 (NICE TO HAVE)
- Progressive Web App (PWA) with offline support.
- Multilingual AI assistant support (English and Urdu).
- Advanced course and learning resource recommendation engine.
- External calendar synchronization (Google Calendar / iCal).
- Email and SMS provider notifications.
