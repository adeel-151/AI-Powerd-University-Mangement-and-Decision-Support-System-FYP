# AI Microservice & Gateway Endpoints

Public Express gateway prefix: `/api/v1/ai/*` (protected by `authenticate` and `requireFeatureFlag('ai_decision_support')`)  
Internal FastAPI microservice base: `http://localhost:8000/api/v1` (protected by `CircuitBreaker`, `X-Request-ID`, and `X-AI-Service-Secret`)

---

## 1. Grounded AI Copilot
- **`POST /api/v1/ai/chat`**: Synchronous permission-scoped RAG response (`reply`, `sources`, `conversationId`, persisted in `ai_conversations` / `ai_messages` and logged in `ai_usage_logs`).
- **`POST /api/v1/ai/chat/stream`**: Server-Sent Events (`Content-Type: text/event-stream`) gateway proxying FastAPI `POST /api/v1/copilot/chat/stream`. Emits `event: status`, `event: sources`, `event: delta`, and `event: done` frames when `chatbot_streaming` flag is enabled (or streams deterministic grounded chunks when offline/tripped).
- **`GET /api/v1/ai/conversations`** & **`GET /api/v1/ai/conversations/:id/messages`**: Retrieve user-scoped conversation threads.
- **`POST /api/v1/ai/messages/:id/feedback`**: Submit helpful (`1`) or unhelpful (`-1`) feedback ratings on assistant replies.

---

## 2. Faculty Assessment & Grievance Assistants
- **`POST /api/v1/ai/generate-questions`** (alias **`/question-draft`**): Teachers/Admins generate Bloom's taxonomy MCQs/short questions saved cleanly in `draft` status awaiting approval (`PATCH /api/v1/questions/:id/approve`).
- **`POST /api/v1/ai/triage-complaint`** (alias **`/classify-complaint`**): NLP urgency score, category (`harassment`, `examination`, `facilities`, etc.), sentiment, and routing advisory via `aiCircuitBreaker`.

---

## 3. Early Warning Risk, Timetable CSP & Exam Proctoring
- **`GET /api/v1/ai/risk/telemetry`** & **`GET /api/v1/ai/risk-assessments`**: Department-scoped at-risk cohort analytics.
- **`POST /api/v1/ai/risk/recalculate`**: Computes early-warning scores deterministically/via FastAPI; supports `?async=true` or `{ "async": true }` returning **`HTTP 202 Accepted`** with durable `background_jobs` tracking (`job_update` WS push).
- **`PATCH /api/v1/ai/risk/:id/flag`** & **`POST /api/v1/ai/risk/send-warning`**: Admin/Teacher counseling review & manual warning dispatch.
- **`POST /api/v1/ai/timetable/optimize`**: Invokes CSP constraint solver (`/timetable/optimize`) with deterministic conflict-free fallback.
- **`POST /api/v1/ai/exams/proctoring-score`**: Evaluates exam telemetry logs (`tab_switches`, `multiple_faces`, `copy_paste`, etc.), returns integrity score, and emits real-time **`proctoring_alert`** events over WebSockets to authorized `'proctoring'` subscribers and Super Admins.

---

## 4. AI Observability & Offline Evaluation
- **`GET /api/v1/ai/metrics`** (Admins): Live token estimation, latency, fallback rate, satisfaction score, and `aiCircuitBreaker.getStatus()`.
- **`GET /api/v1/ai/evaluation`** (Admins): Serves `ai-service/app/evaluation/datasets/eval_report_latest.json` offline benchmark results.
