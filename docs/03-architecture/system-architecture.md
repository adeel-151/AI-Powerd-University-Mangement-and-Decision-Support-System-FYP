# System Architecture and Technical Design

This document details the implemented multi-tier system architecture, frontend/backend layout, real-time WebSocket bus, resilient AI service boundaries, and request flows in **UniSmart AI**, reflecting **Chapter 8 of the Master FYP Specification Document** and the production codebase.

---

## 1. Logical Architecture (Master Chapter 8.1)
The platform separates presentation, authoritative ERP logic, relational storage, durable background execution, and assistive AI services. The Node.js/Express backend remains the single policy engine while Python FastAPI handles RAG synthesis, risk scoring, constraint optimization, NLP triage, and proctoring evaluation.

```
Browser / React 19 Client (Vite 8 + Tailwind v4)
       │
       ├── HTTPS / REST / SSE (/api/v1/*, /api/v1/ai/chat/stream)
       └── WSS (/ws — First-Frame JWT Auth & RBAC Channels)
       ▼
Node.js + Express.js API Gateway & Services (:5000)
       │      │      │      │      │
       │      │      │      │      └─► Prometheus /metrics/prometheus
       │      │      │      └────────► WebSocket Hub (O(1) User/Role/Dept/Channel Rooms)
       │      │      └───────────────► Durable Job Queue (PostgreSQL background_jobs)
       │      └──────────────────────► PostgreSQL 18 (Authoritative Store & Audit Trail)
       └─► CircuitBreaker (CLOSED/OPEN/HALF_OPEN) + X-Request-ID
               ▼
Python FastAPI AI Microservice (:8000)
       ├─► Role-Scoped Vector RAG Store (institutional_regulations.json / ChromaDB)
       ├─► Copilot Sync & SSE Streamer (/copilot/chat, /copilot/chat/stream)
       └─► Risk, Question Gen, NLP Triage, Timetable CSP, Proctoring Analyzers
```

---

## 2. Frontend Architecture (Master Chapter 8.2)

| Layer | Implemented Files & Responsibilities |
|---|---|
| **Routes & Guards** | `src/routes/app-routes.jsx` (lazy-loaded code splitting + Suspense), `protected-route.jsx` (JWT & role guard). |
| **Pages** | 38 implemented pages organized under `pages/auth/`, `pages/student/`, `pages/teacher/`, `pages/dept-admin/`, `pages/super-admin/`, and `pages/common/`. |
| **Feature Studios & Modals** | `features/timetable/timetable-collision-studio.jsx`, `components/ai/AiCopilotWidget.jsx` (SSE streaming), `components/common/data-table-pro.jsx`, `confirm-dialog.jsx`, `command-palette.jsx`. |
| **Hooks & Telemetry** | `hooks/use-websocket.js` (first-frame JWT auth, RBAC topic subscriptions, reconnect catch-up), `hooks/use-unsaved-changes.js`. |
| **API & Design Utilities** | `lib/api.js` (Axios + silent refresh interceptor), `lib/query-keys.js` (canonical React Query keys), `lib/chart-theme.js` (Sovereign Oxford Recharts theme). |
| **State Management** | TanStack Query v5 (`staleTime` + WS cache invalidation/optimistic sync) and Zustand v5 stores (`auth.store.js`, `theme.store.js`, `realtime.store.js`). |

---

## 3. Node.js + Express.js Backend Structure (Master Chapter 8.3)
```
backend/src/
├── server.js                      # HTTP server + WebSocket Hub initialization
├── app.js                         # Security middleware, CORS, rate limits, /health, /metrics/prometheus, /api mount
├── config/                        # Env validation, Winston structured logger
├── database/                      # pg Pool (non-fatal recovery + closePool), transaction helper
├── middleware/                    # authenticate, authorize-role, authorize-permission, scope-department, validate-request, idempotency, request-id, cache, metrics.middleware
├── routes/v1/                     # Health routes & unified /api/v1 module router
├── services/                      # audit.service.js, feature-flag.service.js, job-queue.service.js, webhook.service.js
├── utils/                         # api-response.js, circuit-breaker.js, cache.js, optimistic-lock.js, password.js, token.js
├── websocket/index.js             # O(1) indexed WebSocket Hub + RBAC subscription guards
└── modules/                       # Domain modules: auth, users, profile, university, academic-sessions, students, teachers, enrollments, attendance, timetable, fees, assessments, exams, results, complaints, announcements, notifications, analytics, ai, audit, uploads, webhooks, system (backup, jobs, feature-flags, settings, metrics)
```

---

## 4. Backend Design & Resilience Rules (Master Chapter 8.4)
- **Thin Controllers & Layered Modules**: Controllers parse HTTP payloads and delegate to domain services and parameterized `pg` repositories.
- **Validation & Transactions**: Joi validation middleware executes prior to services; multi-step mutations run inside `withTransaction()`.
- **Request Tracing**: `request-id.js` assigns `X-Request-ID` on ingress, includes it in Winston logs and error/success envelopes, and forwards `X-Request-ID` to FastAPI (`propagate_request_id` middleware).
- **Fault Isolation**: Every FastAPI integration (`chat`, `stream`, `questions`, `complaints`, `risk`, `timetable`, `proctoring`) executes through `aiCircuitBreaker.execute(...)` with deterministic fallbacks when the AI service trips OPEN.
- **Durable Async Execution**: Long-running tasks (`risk_recalculation`, `database_backup`) enqueue into PostgreSQL `background_jobs` (`HTTP 202 Accepted`) via `jobQueueService` and broadcast progress (`0-100%`) over WebSockets.

---

## 5. Hardened Real-Time Architecture (Master Chapter 8.5)
- **Zero Token URL Exposure**: Clients upgrade cleanly to `/ws` without `?token=` query strings and authenticate in the first JSON frame (`{ type: 'auth', token }`). Connections failing auth within 8 seconds are terminated with close code `4001`.
- **O(1) Indexed Delivery Rooms**: Active sockets are indexed into `userRooms`, `roleRooms`, `deptRooms`, and `customRooms` maps, eliminating O(N) full-client scans on targeted events (`new_notification`, `new_announcement`, `proctoring_alert`, `complaint_updated`, `attendance_updated`, `timetable_updated`, `feature_flag_updated`, `settings_updated`, `job_update`).
- **RBAC Channel Subscriptions**: `canSubscribeChannel(ws, channel)` restricts `system:metrics` & `system:jobs` to Super/Dept Admins, `proctoring` to Admins/Teachers, and standard academic topics (`notifications`, `announcements`, `timetable`, `complaints`) to authenticated members.

---

## 6. AI Service Boundary & Streaming Flow (Master Chapters 8.6–8.7)
1. Client sends an authenticated request to `POST /api/v1/ai/chat/stream` (or `/chat`) with Bearer JWT.
2. Express validates role, object ownership, and `ai_decision_support` / `chatbot_streaming` feature flags, then retrieves only permitted student/faculty/admin records from PostgreSQL.
3. `AiService` forwards scoped context + `X-Request-ID` to FastAPI (`POST /api/v1/copilot/chat/stream`) wrapped in `aiCircuitBreaker`.
4. FastAPI streams `event: status`, `event: sources`, `event: delta`, and `event: done` SSE frames; if FastAPI is unreachable or the circuit is OPEN, Node.js streams a deterministic grounded fallback without dropping UX continuity.
5. Token/latency/fallback telemetry persists in `ai_usage_logs`, and actions remain human-reviewed/advisory-only.
