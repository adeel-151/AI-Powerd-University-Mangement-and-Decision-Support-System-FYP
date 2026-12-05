# Evaluation & Verification Evidence

This document records the directly observed automated verification, AI grounding evaluation, frontend build validation, and schema readiness evidence in the UniSmart AI workspace.

---

## 1. AI Microservice & RAG Grounding Verification (`npm run test:ai`)

Executed via `cd ai-service && .venv\Scripts\python.exe test_ai_layer.py` (**9/9 checks passed**):

| Check | Result | Observed Output |
| :--- | :--- | :--- |
| `[TEST 1/1]` Vector Store RAG Retrieval | **PASS** | Matched `[Dean's Honor List & Merit Criteria]` (`Score: 0.5009`) |
| `[TEST 2/2]` Student Dropout Risk Prediction | **PASS** | Risk Score `0.847`, Level `CRITICAL`, `4` flagged contributing factors |
| `[TEST 3/3]` Grievance NLP Triage & Sentiment | **PASS** | Category `HARASSMENT`, Urgency `0.98`, priority `URGENT` |
| `[TEST 4/4]` Intelligent Timetable Optimization | **PASS** | Scheduled `6/6` sessions with `100%` collision-free placement |
| `[TEST 5/5]` Exam Anti-Cheat Proctoring Anomaly | **PASS** | Integrity Score `30.0/100`, Cheat Probability `0.7` |
| `[TEST 6/6]` Exam Proctoring Clean Baseline | **PASS** | Clean session verified |
| `[TEST 7/7]` Copilot Semantic RAG RBAC Filtering | **PASS** | Unauthorized role retrieval blocked cleanly |
| `[TEST 8/8]` Offline Evaluation Metrics Benchmark | **PASS** | Matches `eval_report_latest.json` telemetry below |
| `[TEST 9/9]` Copilot SSE Streaming Pipeline | **PASS** | Emitted `19 SSE frames` cleanly |

### Groundedness Report (`ai-service/app/evaluation/datasets/eval_report_latest.json`)

| Metric | Recorded Value |
| :--- | :--- |
| `status` | `executed` |
| `datasetSize` | `9` evaluation cases |
| `corpusDocumentsCount` | `10` indexed documents |
| `groundednessPct` | `100.0%` |
| `taskSuccessRatePct` | `100.0%` |
| `falseAnswerRatePct` | `0.0%` |
| `permissionSafetyPct` | `100.0%` |
| `avgLatencyMs` | `0.053 ms` *(deterministic offline RAG benchmark)* |

---

## 2. Frontend Static Analysis, Route Contracts & Build

| Check | Command | Observed Result |
| :--- | :--- | :--- |
| **Static Linting** | `npm run lint` (`oxlint`) | `0` errors (`45` warnings across `77` frontend files; backend ESLint clean) |
| **Portal Route Contracts** | `node frontend/src/tests/routes/app-contracts.test.mjs` | Passed (`38` page components mapped cleanly across `44` portal routes) |
| **Production Build** | `npm run build:frontend` (`vite build`, Vite `v8.3.4`) | Succeeded (`2339` modules transformed) |

---

## 3. Backend Automated Suite (`npm run test:backend`)

- **Coverage Scope (13 Suites, 148 Tests)**:
  - `unit/` (10 suites): `academic-validation`, `api-response`, `assessments-validation`, `enterprise-features` (`.json.gz` backup/restore + OpenMetrics), `operations-validation`, `password`, `profile-validation`, `resilience-realtime` (`CircuitBreaker`, `JobQueueService`, `O(1)` WS rooms), `services-validation`, and `token`.
  - `api/` (`gap-remediation.test.js`): Controller/service contracts across questions, complaints, timetables, AI gateway, and streaming responses.
  - `integration/` (`acceptance-suite.test.js`): End-to-end mocked workflow acceptance checks.
  - `security/` (`security.test.js`): `401`/`403` RBAC guards, object-level scoping, and governance endpoint protection.
- **Latest Run Note**: Under `jest --coverage` instrumentation (runs loopback Supertest mocks, which require unsandboxed host loopback on Windows), `12/13` suites (`147/148` tests) passed; `resilience-realtime.test.js` exhibited `1` timing-sensitive failure on its `resetTimeoutMs: 30` open-circuit guard assertion where wall-clock execution between setup and probe exceeded `30 ms`.

---

## 4. Database Schema & Real-Time Architecture Evidence

- **PostgreSQL Schema**: `22` sequential DDL & migration scripts (`database/00_extensions.sql` through `database/22_background_jobs.sql`) backing **49 live base tables** in `unismart_ai`.
- **Real-Time & Resilience Primitives**:
  - `O(1)` WebSocket room dispatch (`user:*`, `role:*`, `dept:*`, `section:*`, `all`) with first-frame JWT authentication (`4001` timeout protection).
  - Durable PostgreSQL-backed `JobQueueService` (`background_jobs` table) powering asynchronous (`202 Accepted`) operations with WebSocket completion notifications.
  - OpenMetrics exposition mounted at `GET /metrics/prometheus` per `infrastructure/monitoring/prometheus.yml`.
