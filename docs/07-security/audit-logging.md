# Audit Logging & Compliance Specification

## 1. Purpose of Audit Logging
In academic management, non-repudiation and forensic traceability are critical. The system must guarantee that any unauthorized grade adjustment, attendance tampering, or role elevation can be precisely investigated with definitive evidence of who made the change, when, from what IP address, and what the previous value was.

---

## 2. Table Schema: `audit_logs`

```sql
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    old_values JSONB NULL,
    new_values JSONB NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Immutable security enforcement: disallow UPDATE or DELETE on audit_logs
CREATE RULE no_update_audit_logs AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE no_delete_audit_logs AS ON DELETE TO audit_logs DO INSTEAD NOTHING;
```

---

## 3. Audited Events
The system automatically logs an entry for the following triggers:
1. `USER_ROLE_CHANGED`: User role elevated or revoked.
2. `GRADE_MODIFIED`: Examination or continuous assessment score edited after initial publication.
3. `ATTENDANCE_OVERRIDDEN`: Attendance status changed post-session submission.
4. `TIMETABLE_SLOT_DELETED`: Lecture schedule slot dropped.
5. `COMPLAINT_RESOLVED`: Grievance marked as resolved with administrative remarks.
6. `AI_PROMPT_INJECTION_FLAGGED`: Security middleware detects malicious prompt tampering attempt.

---

## 4. Audit Log Querying & Export
- **Access**: Strictly restricted to `super_admin`.
- **Filtering**: Searchable by `actor_id`, `entity_type`, date range, and IP address.
- **Export**: Generates cryptographically hashed CSV/JSON exports for external accreditation review.
