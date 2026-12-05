# Test Strategy

UniSmart AI validates system correctness across frontend contracts, backend domain logic, database/API integration, security boundaries, and AI grounding through repeatable automated test commands configured in the workspace root `package.json`.

---

## 1. Automated Verification Layers

| Layer | Target Scope | Primary Artifacts | Workspace Command |
| :--- | :--- | :--- | :--- |
| **Static Analysis & Bundle Build** | React 19 JSX syntax, hooks rules, Vite production bundle | `frontend/src/**/*`, Vite 8 config | `npm run lint` / `npm run build:frontend` |
| **Frontend Route Contracts** | Portal route definitions, role prefixes, layout/route integrity | `frontend/src/tests/routes/app-contracts.test.mjs` | `node frontend/src/tests/routes/app-contracts.test.mjs` |
| **Backend Unit Suites** | Validation, JWT/password utils, API envelopes, `CircuitBreaker`, `JobQueueService`, WebSocket rooms, `.json.gz` backup, Prometheus format | `backend/src/tests/unit/*.test.js` | `npm run test:backend` |
| **Backend API & Integration** | End-to-end controller/route contracts, academic & complaint workflows, audit trails | `backend/src/tests/api/gap-remediation.test.js`, `backend/src/tests/integration/acceptance-suite.test.js` | `npm run test:backend` / `npm run test:acceptance` |
| **Security & RBAC Tests** | Auth guards, role enforcement, object-level scoping, WebSocket/header security | `backend/src/tests/security/security.test.js` | `npm run test:backend` |
| **AI Service & RAG Eval** | RAG groundedness, permission filtering, complaint triage, timetable/proctoring helpers | `ai-service/` (`test_ai_layer.py`, `eval_cases.json`) | `npm run test:ai` |

---

## 2. Backend Unit Test Inventory (`backend/src/tests/unit/`)

- `academic-validation.test.js` — Faculties, departments, programs, courses, sections, and enrollment validation.
- `api-response.test.js` — Standard `{ success, data, meta, error }` HTTP envelope helpers.
- `assessments-validation.test.js` — Assessment creation, grading, and result publication validation.
- `enterprise-features.test.js` — `.json.gz` streaming backup payloads, FK-ordered restore validation, and OpenMetrics/Prometheus formatting.
- `operations-validation.test.js` — System settings, feature flags, timetables, and exams schema rules.
- `password.test.js` — Password hashing and constant-time verification checks.
- `profile-validation.test.js` — 2FA challenge validation, session revocation rules, and profile change request checks.
- `resilience-realtime.test.js` — `CircuitBreaker` state transitions (`CLOSED` / `OPEN` / `HALF_OPEN`), `JobQueueService` queuing/retries, and `O(1)` WebSocket room dispatch.
- `services-validation.test.js` — Fee ledger, complaints, notifications, and analytics input rules.
- `token.test.js` — Access/refresh JWT signing, TTL claims, and rotation verification.

---

## 3. Release Verification Gate

Before tagging a build or milestone submission, all five workspace checks should pass cleanly:
1. `npm run lint` (`oxlint` with zero errors)
2. `node frontend/src/tests/routes/app-contracts.test.mjs`
3. `npm run build:frontend` (`vite build`)
4. `npm run test:backend`
5. `npm run test:ai`
