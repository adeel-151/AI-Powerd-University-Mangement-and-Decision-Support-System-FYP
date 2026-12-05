# API and Integration Specification

This document defines the implemented REST, SSE streaming, WebSocket, and Prometheus endpoints for **UniSmart AI**, reflecting **Chapter 10 of the Master FYP Specification Document** and `backend/src/routes/v1/index.js`.

---

## 1. Conventions & Tracing
- **Base Prefix**: `/api/v1/...` (plus root observability probes `GET /health` and `GET /metrics/prometheus`).
- **Response Envelope**: Unified `{ success, message, data, meta: { requestId } }` or `{ success: false, error: { code, message }, meta: { requestId } }`.
- **Correlation & Idempotency**: `X-Request-ID` is generated/echoed and forwarded to Python FastAPI; `Idempotency-Key` / `X-Idempotency-Key` guards mutating requests.
- **Validation & Async**: Joi request validation (`middleware/validate-request.js`) and `HTTP 202 Accepted` asynchronous job queuing on heavy background operations (`?async=true`).

---

## 2. Implemented Endpoint Catalog

| Area | Primary Endpoints | Access |
|---|---|---|
| **Health & OpenMetrics** | `GET /health`, `GET /api/v1/health`, `GET /metrics/prometheus`, `GET /api/v1/metrics`, `GET /api/v1/metrics/prometheus` | Public probes (`/health`, `/metrics/prometheus`), Admin (`/api/v1/metrics*`) |
| **Auth (`/auth`)** | `POST /login`, `POST /verify-2fa`, `POST /forgot-password`, `POST /reset-password`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /change-password` | Public (`login`, `refresh`, `reset`) / Authenticated |
| **Profile & Sessions (`/profile`)** | `GET/PUT /me`, `POST /2fa/toggle`, `POST /notifications/preferences`, `POST /sessions/revoke-others`, `POST/GET /requests`, `PATCH /requests/:id` | Authenticated / Admin (`PATCH /requests/:id`) |
| **Users & Hierarchy** | `/users`, `/faculties`, `/departments`, `/programs`, `/academic-sessions`, `/rooms`, `/courses`, `/sections` | Super Admin / Dept Admin |
| **Academic Ops** | `/students`, `/teachers`, `/enrollments`, `/attendance`, `/fees`, `/assessments`, `/assignments`, `/submissions`, `/questions`, `/exams`, `/results` | Role & ownership scoped |
| **Timetable (`/timetable`)** | `GET /`, `GET /weekly`, `POST /`, `PUT /:id`, `POST /check-collision`, `POST /auto-generate`, `POST /generate`, `POST /approve` | Authenticated (`weekly`, list) / Admin (mutations & approve) |
| **Complaints (`/complaints`)** | `GET /`, `GET /:id`, `POST /`, `PATCH /:id/status`, `POST /:id/feedback`, `GET /analytics/summary` | Requester / Admin |
| **Communication** | `/announcements`, `/notifications`, `/uploads`, `/webhooks` | Scoped / Authenticated |
| **Analytics (`/analytics`)** | `GET /dashboard`, `GET /attendance-risk`, `GET /gpa-distribution`, `GET /department-performance` | Admin / Teacher |
| **AI Gateway (`/ai`)** | `GET /conversations`, `GET /conversations/:id/messages`, `POST /chat`, `POST /chat/stream` (SSE), `POST /generate-questions`, `POST /triage-complaint`, `POST /risk/recalculate[?async=true]`, `GET /risk/telemetry`, `GET /risk-assessments`, `PATCH /risk/:id/flag`, `POST /risk/send-warning`, `POST /timetable/optimize`, `POST /exams/proctoring-score`, `POST /messages/:id/feedback`, `GET /metrics`, `GET /evaluation` | Feature-flagged (`ai_decision_support`) & RBAC scoped |
| **System & Jobs (`/system`)** | `GET/PATCH /system/feature-flags`, `GET/PATCH /system/settings`, `POST /system/backup[?async=true]`, `GET /system/backup`, `GET /system/backup/download/:filename`, `POST /system/backup/restore`, `GET /system/jobs`, `GET /system/jobs/:id`, `/audit-logs` | Admin / Super Admin |
| **WebSockets (`/ws`)** | Upgrade `/ws` -> first-frame `{ type: 'auth', token }` -> `{ type: 'subscribe', channel }` | Authenticated (`proctoring`, `system:jobs`, `system:metrics` RBAC-guarded) |

---

## 3. API Security Controls
- **JWT + Session Store**: Short-lived access tokens + HTTP-only refresh cookie tracked in `user_sessions`, plus optional 2FA OTP challenges (`two_factor_challenges`).
- **RBAC & Object Ownership**: `authenticate` -> `authorizeRole` -> `authorizePermission` -> `scopeDepartment` / object-level validation.
- **Strict Rate Limiting & CORS**: Global `/api/` limiter, stricter `/api/v1/ai` & `/api/v1/auth` limiters, Helmet headers, `hpp`, and configured CORS origin whitelist.
