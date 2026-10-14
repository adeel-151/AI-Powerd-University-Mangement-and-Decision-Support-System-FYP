# Aim, Objectives and Success Criteria

This document defines the overarching aim, SMART-oriented objectives, and success criteria for **UniSmart AI**, strictly reflecting **Chapter 4 of the Master FYP Specification Document**.

---

## 1. Aim (Master Chapter 4.1)
To design and implement an AI-powered university management platform that centralizes academic and administrative workflows, improves access to institutional information, and provides responsible AI-assisted automation and decision support.

---

## 2. SMART-Oriented Objectives (Master Chapter 4.2)

| ID | Objective | Implementation Outcome |
|---|---|---|
| **O1** | Build secure identity and role management | Deliver login, session/token controls, RBAC, protected routes, and audit logging. |
| **O2** | Centralize academic operations | Implement students, teachers, departments, programs, courses, sections, attendance, assessments, exams, and results. |
| **O3** | Improve communication | Implement announcements, notifications, complaints, status updates, and real-time events. |
| **O4** | Add AI assistance | Implement grounded Q&A, question generation, complaint classification, and one predictive/optimization capability. |
| **O5** | Provide analytics | Create dashboards for attendance, academic performance, operational issues, and system usage. |
| **O6** | Validate quality | Complete unit, integration, API, security, usability, and AI evaluation tests. |
| **O7** | Deploy professionally | Deploy frontend, backend, database, and AI components with environment configuration, backups, and monitoring. |

---

## 3. Success Criteria (Master Chapter 4.3)
- All protected modules enforce server-side authorization; UI hiding alone is never treated as security.
- Core student and teacher workflows complete successfully under expected validation rules.
- Database constraints prevent duplicate and inconsistent academic records.
- AI assistant responses are grounded in approved institutional sources for knowledge questions.
- AI-generated questions are saved only after teacher review/approval.
- Analytics and risk scores clearly label predictions as estimates rather than facts.
- Critical endpoints have automated tests and representative security cases.
- The final demo can show at least one complete student, teacher, admin, and AI workflow.
