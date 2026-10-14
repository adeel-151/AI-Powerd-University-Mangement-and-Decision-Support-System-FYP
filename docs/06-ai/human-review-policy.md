# Human-in-the-Loop Governance Policy

## 1. Principles of Academic Accountability
In higher education, automated decisions affecting grades, course completion, degree eligibility, or disciplinary proceedings carry profound legal, ethical, and career implications. In accordance with university ethics guidelines and international AI regulations (e.g. EU AI Act for educational technology), **UniSmart AI enforces a mandatory Human-in-the-Loop (HITL) policy across all AI features**.

---

## 2. Policy Matrix by Feature

| AI Feature | AI Role | Mandatory Human Role | Enforced Safeguard |
|---|---|---|---|
| **Question Generator** | Suggests draft questions & distractors | Course Instructor reviews, edits, and approves | Questions are tagged `is_approved: false` / `status: "draft"`. Students cannot view or take them until explicitly approved by the teacher. |
| **Early Warning Risk Scorer** | Identifies at-risk attendance/performance patterns | Academic Advisor / HOD reviews advisory flag | Risk scores are purely advisory. No student is debarred or placed on probation automatically by an algorithm. |
| **Complaint Classifier** | Recommends category & urgency score | HOD / Grievance Officer reviews and assigns | System allows department staff to override AI category tags and urgency scores before formal investigation. |
| **Copilot Q&A** | Synthesizes official policy clauses | Official Handbook remains authoritative reference | Answers state: *"Based on Section X of the Handbook. In case of legal ambiguity, the written official gazette prevails."* |

---

## 3. Override Auditing
Whenever a human administrator overrides an AI suggestion (e.g., changing an AI urgency score from 4 to 2, or rejecting a generated question), the system records the override in `audit_logs` to maintain continuous evaluation benchmarks.
