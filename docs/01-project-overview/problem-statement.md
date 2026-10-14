# Problem Statement and Opportunity

This document establishes the problem domain, opportunities, and core engineering challenge for **UniSmart AI**, strictly reflecting **Chapter 3 of the Master FYP Specification Document**.

---

## 1. Problem Statement (Master Chapter 3.1)
The project addresses the common institutional problem of fragmented university workflows. Students may need separate channels for timetables, attendance, announcements, assessments, and complaints. Teachers may duplicate records across spreadsheets and messaging platforms. Administrators may lack a unified dashboard for attendance trends, student performance, complaint resolution, and operational status. These gaps create delays, inconsistent records, avoidable manual work, and limited visibility.

---

## 2. Opportunity (Master Chapter 3.2)

| Current Pain Point | UniSmart AI Response | Measurable Indicator |
|---|---|---|
| **Fragmented information** | Centralized role-based portal | Fewer steps to complete common tasks |
| **Manual attendance monitoring** | Automated thresholds + risk insights | Reduction in manual monitoring effort |
| **Timetable conflicts** | Constraint-based timetable assistant | Conflict count before/after optimization |
| **Repeated student queries** | Grounded AI University Copilot | Answer usefulness / resolution rate |
| **Unstructured complaints** | AI classification + routing | Correct-category and routing rate |
| **Limited institutional insight** | Analytics dashboards + alerts | Time required to identify risk patterns |
| **Weak traceability** | Audit logs | Percentage of sensitive actions logged |

---

## 3. Research / Engineering Challenge (Master Chapter 3.3)
The engineering challenge is to combine transactional software with AI capabilities without sacrificing correctness. CRUD workflows are deterministic; AI outputs are probabilistic. The system therefore separates authoritative records from generated suggestions, uses permissions before retrieval, validates actions on the Node.js/Express backend, and records important AI interactions for review.
