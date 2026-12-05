# Architecture Decision Records (ADR)

This document records the foundational architectural decisions made for **UniSmart AI**, including context, alternatives considered, decision outcome, and consequences.

---

## ADR-001: Selection of PostgreSQL over MongoDB as Primary Database
- **Status**: Accepted
- **Context**: University management systems require complex relational integrity (foreign keys between users, courses, sections, enrollments, attendance, and grades), multi-row ACID transactions, and strict schema validation.
- **Alternatives Considered**:
  - *MongoDB / Document Store*: Highly flexible schema, but lacks native relational constraint enforcement, multi-table foreign keys, and requires complex application-level joining.
  - *MySQL*: Strong relational support, but less advanced JSON/array manipulation and concurrency features compared to PostgreSQL.
- **Decision**: Select PostgreSQL 15+.
- **Consequences**:
  - *Positive*: Strict data integrity, composite unique constraints prevent duplicate attendance, reliable relational queries, robust ACID transactions.
  - *Trade-off*: Schema modifications require forward migration scripts rather than dynamic schema updates.

---

## ADR-002: Dedicated Python FastAPI Service for AI Pipelines
- **Status**: Accepted
- **Context**: AI orchestration involves vector search (ChromaDB), embedding models (Sentence-Transformers), and LLM frameworks (LangChain). Node.js has nascent AI libraries, but the Python ecosystem is the gold standard for ML/NLP.
- **Alternatives Considered**:
  - *Single Monolithic Node.js App with LangChain.js*: Avoids maintaining two runtimes, but lacks native Python data science libraries (PyTorch, Sentence-Transformers, ChromaDB Python client).
  - *Direct Frontend Calls to LLM Provider*: Exposes API keys to the browser, violates permission filtering, and prevents institutional audit logging.
- **Decision**: Build an isolated Python FastAPI microservice invoked only by the Node.js backend.
- **Consequences**:
  - *Positive*: Best-in-class AI/ML tools; independent scaling; zero downtime for core ERP if the AI service fails.
  - *Trade-off*: Developers must maintain two runtime environments (Node.js and Python).

---

## ADR-003: Stateless JWT with HTTP-Only Cookie Refresh Strategy
- **Status**: Accepted
- **Context**: The web application requires secure authentication that works seamlessly across page reloads and scales horizontally without centralized server session stores (like Redis).
- **Alternatives Considered**:
  - *Server-Side Sessions with Redis*: Stateful, requires running and maintaining a Redis cache cluster.
  - *JWT Stored in LocalStorage*: Vulnerable to Cross-Site Scripting (XSS) attacks stealing tokens.
- **Decision**: Dual-token architecture. Short-lived Access Token (15m TTL) kept in React memory; Long-lived Refresh Token (7d TTL) stored in an HTTP-only, SameSite=Strict, Secure cookie.
- **Consequences**:
  - *Positive*: High resistance to XSS token theft; stateless horizontal API scaling; seamless background token rotation.
  - *Trade-off*: Requires silent refresh interceptors on the frontend.

---

## ADR-004: Decoupled Human-in-the-Loop Governance for AI Outputs
- **Status**: Accepted
- **Context**: In higher education, automated decisions affecting grades, examinations, or student discipline carry high ethical and legal risks.
- **Alternatives Considered**:
  - *Autonomous AI Publishing*: Allowing AI to directly publish exam papers or debar students. Rejected due to hallucination risks and lack of human accountability.
- **Decision**: Enforce "Draft-by-default" and "Advisory-only" status on all AI outputs.
- **Consequences**:
  - *Positive*: Full compliance with academic integrity guidelines; faculty retain absolute authority over questions and marks.
  - *Trade-off*: Requires user interface workflows for reviewing, editing, and approving AI drafts.

---

## ADR-005: O(1) Indexed WebSocket Rooms & First-Frame Authentication
- **Status**: Accepted & Implemented
- **Context**: Query-string JWTs (`?token=...`) risk leaking credentials in HTTP access logs/proxies, and `O(N)` scans across all WebSocket connections degrade targeted push performance.
- **Decision**: Upgrade cleanly on `/ws` with an 8-second authentication deadline (`4001`), authenticate via the first JSON frame (`{ type: 'auth', token }`), maintain `userRooms`, `roleRooms`, `deptRooms`, and `customRooms` index maps, and enforce RBAC channel guards (`canSubscribeChannel`).
- **Consequences**: Prevents credential leakage in URLs, yields O(1) room lookup during broadcasts, and isolates `proctoring`, `system:jobs`, and `system:metrics` channels by role.

---

## ADR-006: Circuit Breaker Isolation & SSE Streaming for FastAPI Copilot
- **Status**: Accepted & Implemented
- **Context**: Synchronous blocking timeouts on LLM/FastAPI failures slow down Node workers, while buffered-only Copilot replies delay perceived responsiveness.
- **Decision**: Wrap every FastAPI request in a `CircuitBreaker` (`CLOSED -> OPEN -> HALF_OPEN`) with deterministic fallback synthesis, forward `X-Request-ID` end-to-end, and add `/api/v1/ai/chat/stream` Server-Sent Events (`status`, `sources`, `delta`, `done`) controlled by the `chatbot_streaming` feature flag.
- **Consequences**: Immediate fail-fast fallback during AI outages and sub-second token streaming in normal operation.

---

## ADR-007: Durable PostgreSQL Job Queue & Streaming Gzip Backups
- **Status**: Accepted & Implemented
- **Context**: Building 81 MB+ uncompressed JSON database snapshots inside V8 heap and blocking HTTP requests during multi-student risk scoring introduces memory pressure and gateway timeouts.
- **Decision**: Add `background_jobs` (`JobQueueService` returning `HTTP 202 Accepted` + WS `job_update` progress) and upgrade `BackupService` to stream table-by-table JSON chunks through `zlib.createGzip()` into atomic `.json.gz` files (`~3.48 MB` for ~319k rows).
- **Consequences**: ~95% backup compression ratio, bounded heap usage, and resumable UI progress monitoring in `system-page.jsx`.

---

## ADR-008: Sovereign Oxford & Burnished Teal Unified Design System
- **Status**: Accepted & Implemented
- **Context**: Generic slate/indigo Tailwind colors caused contrast issues in Light Mode and visual inconsistency across Admin dashboards and Timetable Scheduling modals.
- **Decision**: Standardize all portals, dashboards, Recharts charts (`lib/chart-theme.js`), modals (`.modal-surface`), inputs (`.input-pro`), badges (`.badge-*`), and buttons (`.btn-*`) around Option A Sovereign Oxford Navy (`#16345C`), Precision Teal (`#0C8787` / `#0F9E9E`), and Champagne Gold (`#C59B27`).
- **Consequences**: Uniform WCAG-compliant Light & Dark mode contrast across dashboards, timetable matrix views, and overlays.
