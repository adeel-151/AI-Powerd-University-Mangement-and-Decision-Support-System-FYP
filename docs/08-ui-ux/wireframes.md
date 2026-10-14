# UI Wireframes & Layout Structures

This document provides textual wireframes illustrating the layout architecture of critical screens in **UniSmart AI**.

---

## 1. Student Dashboard Wireframe (`/student/dashboard`)

```
+-----------------------------------------------------------------------------------+
|  [UniSmart AI Logo]    Semester: Fall 2026          [🔔 Alerts: 2] [Profile: Ahmed] |
+-----------------------------------------------------------------------------------+
| SIDEBAR         | MAIN CONTENT AREA                                               |
| - Dashboard (•) |                                                                 |
| - Timetable     |  Welcome back, Ahmed Khan (BSCS-F22-042)                        |
| - Attendance    |  +-----------------------------------------------------------+  |
| - Assignments   |  | ⚠️ ATTENDANCE ALERT: Software Engineering is at 72.5%     |  |
| - Results       |  | You require 2 consecutive lectures to restore eligibility. |  |
| - Complaints    |  +-----------------------------------------------------------+  |
| - AI Copilot    |                                                                 |
|                 |  +----------------+ +----------------+ +--------------------+  |
|                 |  | Current CGPA   | | Overall Attn.  | | Pending Due Tasks  |  |
|                 |  | 3.42 / 4.00    | | 84.6%          | | 2 Assignments      |  |
|                 |  +----------------+ +----------------+ +--------------------+  |
|                 |                                                                 |
|                 |  TODAY'S SCHEDULE (Wednesday)                                   |
|                 |  +----------+-----------------------+----------+-------------+  |
|                 |  | Time     | Course                | Room     | Teacher     |  |
|                 |  +----------+-----------------------+----------+-------------+  |
|                 |  | 09:00 AM | Algorithms (CS-301)   | Lab 301  | Dr. Tariq   |  |
|                 |  | 11:00 AM | Database Sys (CS-305) | Room 102 | Dr. Maria   |  |
|                 |  +----------+-----------------------+----------+-------------+  |
|                 |                                                                 |
|                 |  [Quick Action: Ask AI Copilot a Question...]                   |
+-----------------------------------------------------------------------------------+
```

---

## 2. Teacher Attendance Roll Call Wireframe (`/teacher/attendance`)

```
+-----------------------------------------------------------------------------------+
| Section: CS-301 Section A | Date: 2026-10-15 | Slot: Slot 1 (09:00 - 10:30 AM)    |
| Topic Covered: [Dynamic Programming - Memoization vs Tabulation________________]  |
+-----------------------------------------------------------------------------------+
|  [Mark All Present]  [Mark All Absent]  Filter: [Search Student Name/Roll...]     |
+----+---------------+-------------------------+--------------------+---------------+
| #  | Roll Number   | Student Name            | Status             | Remarks       |
+----+---------------+-------------------------+--------------------+---------------+
| 01 | BSCS-F22-001  | Ayesha Malik            | [Present] Abs Late | [___________] |
| 02 | BSCS-F22-002  | Bilal Raza              | Present [Absent] Lt| [Medical cert]|
| 03 | BSCS-F22-003  | Daniyal Farooq          | [Present] Abs Late | [___________] |
| 04 | BSCS-F22-004  | Fatima Zahra            | Present Abs [Late] | [15 min late] |
+----+---------------+-------------------------+--------------------+---------------+
| Summary: 42 Present | 3 Absent | 1 Late | Total: 46 Students                      |
| [CANCEL]                                         [CONFIRM & SUBMIT ATTENDANCE]    |
+-----------------------------------------------------------------------------------+
```

---

## 3. Department Admin Timetable Builder Wireframe

```
+-----------------------------------------------------------------------------------+
| Timetable Builder: Fall 2026 | Department: Computer Science | [Run Clash Detector]|
+-----------------------------------------------------------------------------------+
| TIME SLOT    | MONDAY          | TUESDAY         | WEDNESDAY       | THURSDAY     |
+--------------+-----------------+-----------------+-----------------+--------------+
| 08:30-10:00  | CS-101 (Sec A)  | CS-201 (Sec B)  | CS-101 (Sec A)  |              |
|              | Lab 101 - Tariq | Lab 202 - Maria | Lab 101 - Tariq |              |
+--------------+-----------------+-----------------+-----------------+--------------+
| 10:00-11:30  | [!] CLASH DETECT| CS-301 (Sec A)  | Math-201 (Sec C)|              |
|              | Room Lab 101    | Room 102 - Asif | Room 204 - Sana |              |
|              | is double booked|                 |                 |              |
+-----------------------------------------------------------------------------------+
| Conflict Diagnostics Panel:                                                       |
| ⚠️ Conflict 1: Lab 101 double-booked on Monday 10:00 AM by CS-101 and EE-102.     |
| [Auto-Reassign to Lab 103 (Capacity: 50)]                                          |
+-----------------------------------------------------------------------------------+
```
