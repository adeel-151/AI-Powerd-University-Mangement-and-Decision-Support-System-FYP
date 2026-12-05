# Notifications, Analytics, System Control & Observability Endpoints

---

## 1. Notifications & Announcements (`/api/v1/notifications`, `/api/v1/announcements`)
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`: User-scoped notification feed & read-state updates synced with real-time `new_notification` WebSocket events.
- `GET /api/v1/announcements`, `POST /api/v1/announcements`: Role/department broadcasts emitting `new_announcement` WebSocket pushes.

---

## 2. Analytics & Early-Warning Intelligence (`/api/v1/analytics`)
- `GET /api/v1/analytics/dashboard`: Executive institutional KPI counts, faculty ratio, active courses/programs, institutional CGPA, and open grievances.
- `GET /api/v1/analytics/attendance-risk` (alias `/attendance`): Active students below configured statutory attendance eligibility threshold.
- `GET /api/v1/analytics/gpa-distribution`: University-wide GPA standing tier counts (Distinction through Probation).
- `GET /api/v1/analytics/department-performance` (alias `/performance`): Per-department student/faculty/CGPA metrics.

---

## 3. System Control, Background Jobs & Observability (`/api/v1/system`, `/api/v1/metrics`, `/metrics/prometheus`)
- **`GET / PATCH /api/v1/system/feature-flags`**: Runtime DB-persisted flags (`ai_decision_support`, `student_self_registration`, `grade_submission_freeze`, `maintenance_mode`, `online_attendance_qr`, `chatbot_streaming`), emitting `feature_flag_updated` WS events on mutation.
- **`GET / PATCH /api/v1/system/settings/:key`**: Institutional rules (`attendance_threshold`, `grading_scale`), emitting `settings_updated` WS events.
- **`POST /api/v1/system/backup`**, **`GET /api/v1/system/backup`**, **`GET /download/:filename`**, **`POST /restore`**: Streaming `.json.gz` backup snapshots (sync or `?async=true` `202 Accepted`) and FK-ordered transactional merge/replace restores.
- **`GET /api/v1/system/jobs`** & **`GET /api/v1/system/jobs/:id`**: Inspect PostgreSQL-persisted asynchronous background jobs (`risk_recalculation`, `database_backup`).
- **`GET /api/v1/metrics`**: JSON cluster telemetry (`uptime`, `traffic` throughput & P95 latency, memory, `database` pool counts, `cache`, `websocket` metrics, `aiCircuitBreaker` status).
- **`GET /metrics/prometheus`** (and Admin `/api/v1/metrics/prometheus`): OpenMetrics (`text/plain; version=0.0.4`) exposition scraped by Prometheus (`infrastructure/monitoring/prometheus.yml`).
