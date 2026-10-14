# Super Admin & IT Administrator Guide

This guide provides system administrators and university registrars with instructions for managing platform security, user roles, and audit compliance.

---

## 1. User Account & Role Management
1. Navigate to **"Users & Roles"** under Governance.
2. To provision a new user, click **"Add User"**, enter legal name, email, initial temporary password, and assign roles (`student`, `teacher`, `department_admin`, `super_admin`).
3. To disable an account upon graduation or resignation, toggle the account status to **Disabled** (`is_active = false`).

---

## 2. Inspecting Immutable Audit Logs
1. Navigate to **"Audit Logs"** in the sidebar.
2. Filter events by Actor, Action (e.g. `GRADE_MODIFIED`, `ATTENDANCE_OVERRIDDEN`), or Date Range.
3. Each audit entry reveals the exact client IP address, timestamp, previous value, and updated value.
4. Click **"Export Audit Trail"** to download an encrypted CSV/JSON record for external accreditation compliance.

---

## 3. System Telemetry & AI Index Maintenance
1. Access **"System Health"** to view real-time database connection pool metrics, latency, and container status.
2. Under **"AI Governance"**, trigger **"Re-index Knowledge Base"** whenever new university gazette policies or handbooks are updated in `ai-service/data/approved_documents/`.
