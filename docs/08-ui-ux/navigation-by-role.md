# Navigation Architecture by User Role

This document details the navigation structure across the four user roles in **UniSmart AI**, strictly adhering to **Chapter 11.2 of the Master FYP Specification Document**.

---

## 1. Role Navigation Matrix (Master Chapter 11.2)

| Student | Teacher | Department Admin | Super Admin |
|---|---|---|---|
| **Dashboard** | **Dashboard** | **Dashboard** | **University Overview** |
| **My Courses** | **My Courses** | **Students** | **Departments** |
| **Timetable** | **Attendance** | **Teachers** | **Users & Roles** |
| **Attendance** | **Assignments** | **Courses & Sections** | **Audit & Governance** |
| **Assessments** | **Exams/Results** | **Timetable** | **Analytics** |
| **Complaints** | **Students** | **Complaints** | **System Health** |
| **AI Copilot** | **AI Copilot** | **AI Tools** | **AI Governance** |
| **Notifications** | **Announcements** | **Reports** | **Configuration** |

---

## 2. Key Screens Summary (Master Chapter 11.3)
- **Landing / Login Screen**: Secure authentication with multi-role routing.
- **Role-Specific Dashboard**: High-level metrics, active alerts, and quick actions tailored per persona.
- **Course / Section Management**: Term offerings, enrollment assignments, syllabus view.
- **Attendance Screen**: Quick roll call marking, batch toggle, and statistical summary.
- **Student Academic Profile**: Personal records, GPA progression, course history.
- **Exam / Timetable Calendar**: Weekly visual grid with conflict markers and room allocations.
- **Complaint Submission & Tracking**: Triage queue with AI categorization and status timeline.
- **AI Copilot Chat Interface**: Conversational assistant with grounded institutional source citation panel.
- **Admin Analytics**: Interactive filters, cohort drilldowns, and exportable data tables.
- **Audit Log & System Health View**: Tamper-evident activity stream and operational health telemetry.

---

## 3. Accessibility & Usability (Master Chapter 11.4)
- **Keyboard Navigation**: Full tab and shortcut traversal across all interactive forms and tables.
- **Visible Focus Indicators**: High-contrast outline rings on focused components.
- **Non-Color Dependent Indicators**: Icons and clear text labels accompany all status badges.
- **Readable Contrast & Scalable Typography**: WCAG AA conformant contrast ratios.
- **Confirmation Dialogs**: Reserved strictly for high-impact or destructive operations.
- **Deterministic UI States**: Loading spinners, empty placeholders, and contextual error alerts across every data view.
