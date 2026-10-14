# Privacy & Data Retention Policy

## 1. Compliance Alignment
**UniSmart AI** is engineered in alignment with higher education student privacy principles (such as FERPA in the US and national Data Protection acts), treating educational records, grades, and disciplinary files as protected institutional assets.

---

## 2. Data Categorization & Protection

| Data Tier | Examples | Access Controls | Retention Standard |
|---|---|---|---|
| **Tier 1: Public Institutional** | Course catalogs, public faculty directories, general university bylaws | Public / All Authenticated | Indefinite |
| **Tier 2: Operational Academic** | Attendance sessions, assignments, timetables, section rosters | Assigned Students, Section Teacher, HOD | Active Semester + 5 Years |
| **Tier 3: Confidential Student Records** | Transcripts, exam scores, CGPA, medical excused notes, complaints | Student, Authorized HOD, Registrar | Permanent Academic Archive |
| **Tier 4: System & Security** | Audit logs, login timestamps, IP traces | Super Admin Only | Minimum 3 Years |

---

## 3. Data Purging & Anonymization
- **Account Deactivation**: When a student graduates or withdraws, their user account status is set to `is_active: false`. Relational grades and attendance records are preserved for degree verification, but login credentials and active sessions are revoked.
- **AI Query Logs**: Copilot conversation queries are stored in `ai_messages` for user history purposes; however, session logs are decoupled from student national identity numbers.
