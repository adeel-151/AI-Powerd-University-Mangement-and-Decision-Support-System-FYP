# Timetable & Complaints API Endpoints

---

## 1. Timetable Endpoints (`/api/v1/timetable`)

- **`GET /api/v1/timetable`** & **`GET /api/v1/timetable/weekly`**: Retrieve scoped lecture schedules for students, teachers, and admins (`scopeDepartment`).
- **`POST /api/v1/timetable/check-collision`**: Pre-flight collision check verifying room, faculty, and section availability prior to booking.
- **`POST /api/v1/timetable`** (`PUT /:id`, `DELETE /:id`): Create, update, or remove lecture slots (`super_admin`, `department_admin`) backed by PostgreSQL interval overlap enforcement.
- **`POST /api/v1/timetable/auto-generate`** (alias **`/generate`**): CSP/heuristic solver supporting `dry-run` simulation, `draft` persistence, or immediate `commit` publication.
- **`POST /api/v1/timetable/approve`**: Approves drafted timetable slots (`approval_status = 'approved'`) and broadcasts real-time **`timetable_updated`** events over WebSockets.

---

## 2. Complaints & Service Desk Endpoints (`/api/v1/complaints`)

- **`GET /api/v1/complaints`** & **`GET /api/v1/complaints/:id`**: List role-scoped complaints (`student` sees own; `department_admin`/`super_admin` see scoped queue) and full `complaint_status_history`.
- **`POST /api/v1/complaints`**: Submit grievance with `category`, `severity`, optional `location`, and uploaded `evidenceUrl` (`/uploads/*`).
- **`PATCH /api/v1/complaints/:id/status`**: Admin updates workflow state, overrides AI category/priority recommendations, records resolution notes, and emits **`complaint_updated`** WebSocket events to the requester and department admins.
- **`POST /api/v1/complaints/:id/feedback`**: Submitter student (or Super Admin) submits post-resolution star rating (`feedbackRating` 1–5) and `feedbackComment` on resolved tickets.
- **`GET /api/v1/complaints/analytics/summary`**: Departmental grievance backlog summary for Admin/Dept Admin cockpits.
