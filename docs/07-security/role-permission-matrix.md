# Security, Privacy and Governance

This document establishes the security model, authentication standards, authorization boundaries, privacy rules, and auditability requirements for **UniSmart AI**, strictly reflecting **Chapter 12 of the Master FYP Specification Document**.

---

## 1. Security Model (Master Chapter 12.1)
UniSmart AI handles sensitive academic and administrative information. Security is implemented as layered controls rather than a single feature:
```
Identity ──► Authorization ──► Validation ──► Secure Data Access ──► Auditability ──► Monitoring
```

---

## 2. Authentication (Master Chapter 12.2)
- **Password Storage**: Passwords stored using a strong password hashing algorithm (`bcrypt` with cost factor 12).
- **Dual-Token System**: Short-lived access tokens (15 minutes) kept in client application memory, paired with secure HTTP-only refresh cookies.
- **Password Reset**: Password reset tokens are strictly one-time and time-limited (1 hour expiry).
- **Extensions**: Optional email verification and multi-factor authentication can be added as modular extensions.
- **Session Termination**: Logout invalidates active refresh and session state immediately.

---

## 3. Authorization & Typical Access Boundaries (Master Chapter 12.3)

| Role | Typical Access Boundary |
|---|---|
| **Student** | Own profile, own academic records, enrolled courses, allowed services. |
| **Teacher** | Own profile, assigned courses/sections, permitted student data for teaching responsibilities. |
| **Department Admin** | Department-level operational data and workflows. |
| **Super Admin** | University-wide administration, configuration, governance, and audit visibility. |

### Granular RBAC Permissions Matrix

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
| | `attendance:create` | ❌ | ✅ (Assigned) | ✅ | ✅ |
| | `attendance:edit` | ❌ | ✅ (Assigned) | ✅ | ✅ |
| | `attendance:view_all` | ❌ | ❌ | ✅ | ✅ |
| **Assessments** | `assignments:view` | ✅ | ✅ | ✅ | ✅ |
| | `assignments:create` | ❌ | ✅ (Assigned) | ✅ | ✅ |
| | `submissions:upload` | ✅ (Enrolled) | ❌ | ❌ | ❌ |
| | `submissions:grade` | ❌ | ✅ (Assigned) | ✅ | ✅ |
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

---

## 4. Privacy and Data Governance (Master Chapter 12.4)
- **Data Minimization**: Collect only information required for a defined feature.
- **Data Segregation**: Separate operational data from AI interaction metadata where practical.
- **Provider Boundaries**: Do not send unauthorized student records to an external model provider.
- **Retention Rules**: Explicit retention rules for logs, submissions, and AI conversations.
- **Synthetic Test Data**: Use synthetic/anonymized data in development and demonstrations.
- **AI Provider Documentation**: Document which AI providers receive data, what fields are sent, and how retention is handled.

---

## 5. Auditability (Master Chapter 12.5)
Audit logs capture security-sensitive or high-impact events:
- Login failures and security events.
- Role modifications and permission escalations.
- Marks and grade changes with previous and new values.
- Attendance roll call corrections.
- Timetable schedule approvals.
- Complaint status transitions.
- Administrative configuration changes.
- AI actions that influence workflows (recording actor, feature, timestamp, decision/approval status without unnecessarily storing private prompt content).
