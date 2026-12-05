# API & Contract Testing

Automated HTTP API and frontend-route contract verification is implemented across Jest (`backend/src/tests/`) and Node test runners (`frontend/src/tests/`).

---

## 1. Backend API & Integration Suites

- **API Gap Remediation Suite**: `backend/src/tests/api/gap-remediation.test.js`
  - Verifies implemented remediation workflows across authentication, profile session controls, timetable collision/approval routes, complaints (`location`, `evidenceUrl`, `feedback`), fees, proctoring, system settings, and AI gateway endpoints.
- **Integration Acceptance Suite**: `backend/src/tests/integration/acceptance-suite.test.js`
  - Exercises cross-module REST endpoints, envelope consistency (`{ success, data, meta }` / `{ success: false, error }`), status codes (`200`, `201`, `202`, `400`, `401`, `403`, `404`), and audit/telemetry integration.
- **Domain Validator & Service Unit Suites**: `backend/src/tests/unit/*.test.js`
  - Verifies Zod/request validators (`academic-validation`, `assessments-validation`, `operations-validation`, `profile-validation`, `services-validation`), standard envelopes (`api-response.test.js`), resilience primitives (`resilience-realtime.test.js`), and backup/Prometheus utilities (`enterprise-features.test.js`).

---

## 2. Frontend Route & Portal Contract Suite

- **Contract Runner**: `frontend/src/tests/routes/app-contracts.test.mjs`
  - Confirms `frontend/src/routes/app-routes.jsx` exposes all expected role-scoped portals (`/student`, `/teacher`, `/dept-admin`, `/admin`, `/login`) and prevents orphaned or broken route mappings.

---

## 3. Key Verified Contract Scenarios

1. **Standardized Response Envelopes**: All JSON endpoints return predictable `{ success, data, meta }` or `{ success: false, error: { code, message, requestId } }` payloads.
2. **Asynchronous Risk Recalculation (`202 Accepted`)**: Requests to `POST /api/v1/ai/risk/recalculate?async=true` return `202` with a trackable `jobId` in `background_jobs`.
3. **Timetable Collision Guardrails**: Overlapping faculty or room assignments surface conflict details prior to schedule approval (`POST /api/v1/timetable/approve`).
4. **Streaming & Download Endpoints**: `/api/v1/ai/chat/stream` emits Server-Sent Events (`text/event-stream`), `/metrics/prometheus` emits OpenMetrics `text/plain`, and `/api/v1/system/backup/:filename/download` streams valid `.json.gz` gzip archives.
5. **Cross-Service Tracing**: Requests carry `X-Request-ID` across Express HTTP middleware into FastAPI AI calls and error logs.

---

## 4. Execution Commands

```powershell
# Run full backend Jest suite (unit, API, integration, security)
npm run test:backend

# Run acceptance integration suite specifically
npm run test:acceptance

# Run frontend route contract suite
node frontend/src/tests/routes/app-contracts.test.mjs
```
