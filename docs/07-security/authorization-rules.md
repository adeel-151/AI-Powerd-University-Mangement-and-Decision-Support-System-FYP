# Object-Level Authorization Rules

## 1. Beyond Role Checks: Why Object-Level Authorization is Mandatory
Role-Based Access Control (RBAC) alone is insufficient in university administration. For example:
- A user with the `teacher` role must **not** be allowed to enter grades for a section instructed by another faculty member.
- A user with the `student` role must **not** be permitted to download another student's assignment submission.
- A user with the `department_admin` role for Computer Science must **not** edit timetable slots for the Department of Electrical Engineering.

Therefore, **UniSmart AI enforces strict Object-Level Authorization (Ownership & Scope Verification) on the backend**.

---

## 2. Enforcement Rules by Domain

### 2.1 Attendance Recording
- **Rule**: `req.user.id` must match `sections.teacher_id` for the target `sectionId`.
- **Enforcement Middleware**: `authorizeSectionInstructor(req, res, next)`.
- **Failure Action**: If a teacher attempts to post roll call for an unassigned section, the system rejects the request with HTTP 403 Forbidden and logs a potential privilege violation to `audit_logs`.

### 2.2 Student Results & Grades
- **Rule**: A student querying `/api/v1/results/:studentId` can **only** pass their own `studentId` (matching `req.user.studentId`).
- **Exception**: Teachers instructing that specific student in an active section, or Department Admins within that student's department.

### 2.3 Assignment Submissions
- **Rule**: A student submitting an assignment file must have an active status in the `enrollments` table for that section.
- **Enforcement**: Submissions from unenrolled students are rejected with HTTP 422 Unprocessable Entity.

### 2.4 Department Scoping
- **Rule**: Department Admins (HODs) are scoped to their `department_id`.
- **Query Scoping**: All administrative list and update queries automatically inject `WHERE department_id = $1` using the HOD's verified department context.
