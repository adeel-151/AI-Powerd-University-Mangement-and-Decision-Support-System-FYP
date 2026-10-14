# User Acceptance Testing (UAT) Script

This document provides structured test scenarios executed by real university stakeholders (Students, Faculty, and Department Administrators) to evaluate the usability and operational fitness of **UniSmart AI**.

---

## 1. Scenario UAT-01: Teacher Marks Section Attendance
- **Tester Role**: Faculty Member
- **Script Steps**:
  1. Log into the system using faculty credentials.
  2. Click **"Attendance"** from the left navigation menu.
  3. Select course section *CS-101 Section A*, choose today's date, and enter topic *"Introduction to Recursion"*.
  4. Verify all students default to "Present".
  5. Toggle 2 students to "Absent".
  6. Click **"Confirm & Submit Attendance"**.
- **Expected User Result**: Roll call submits in under 30 seconds; updated attendance summary card displays immediately; confirmation toast appears.
- **Tester Feedback**: *"Fast, intuitive, and saves considerable lecture time compared to physical paper registers."*

---

## 2. Scenario UAT-02: Student Inquires via AI Copilot
- **Tester Role**: Undergraduate Student
- **Script Steps**:
  1. Log in with student credentials.
  2. Navigate to **"AI Copilot"**.
  3. Enter query: *"Can I take a semester break, and what is the maximum duration permitted?"*
  4. Inspect the generated answer.
- **Expected User Result**: Answer accurately states university policy on semester freezes with a citation pointing to the Student Handbook clause.
- **Tester Feedback**: *"Immediate answer with exact citation, saving a trip to the department coordinator's office."*

---

## 3. Scenario UAT-03: Timetable Clash Detection
- **Tester Role**: Department Timetable Coordinator
- **Script Steps**:
  1. Access Timetable Builder in the Department Admin portal.
  2. Select an active course section and assign it to *Lab 301* on *Monday 09:00 - 10:30*.
  3. Attempt to assign a second course section to *Lab 301* during the exact same time window.
- **Expected User Result**: System immediately blocks the action with a clear visual conflict alert and proposes an alternative unoccupied laboratory.
- **Tester Feedback**: *"Completely eliminates human scheduling oversights and double-booking errors."*
