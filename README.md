# UniSmart AI
## AI-Powered University Management & Decision Support System

> **Final Year Project (FYP) | Academic Year 2026**  
> Production Full-Stack ERP + Permission-Aware AI Copilot + Real-Time Telemetry

---

### Project Positioning
A unified digital university platform that combines deterministic academic administration, role-based portals, O(1) room-indexed real-time WebSocket synchronization, analytics, and responsible AI assistance into one resilient, modular system.

> [!IMPORTANT]
> **CORE ENGINEERING PRINCIPLES**  
> 1. **Deterministic Core, Assistive AI**: Authoritative records (attendance, grades, fee ledgers, timetable constraints, RBAC) live in PostgreSQL via Node.js/Express. AI features remain strictly assistive behind human review and feature flags.  
> 2. **Permission-Aware Retrieval & Isolation**: The Node.js backend resolves role/object ownership before forwarding scoped context to FastAPI (`X-Request-ID` & `X-AI-Service-Secret`).  
> 3. **Decoupled Fault Tolerance**: An in-process `CircuitBreaker` (`CLOSED -> OPEN -> HALF_OPEN`) isolates FastAPI failures so core university workflows continue uninterrupted with deterministic fallbacks.

---

### Master Project Documentation
- **[Master Project Document](docs/UNISMART_AI_MASTER_PROJECT_DOCUMENT.md)** — Complete 20-chapter FYP specification + Appendices A–D
- **[Documentation Chapter Index](docs/README.md)** — Organized chapter and technical specification directory

---

### Implemented Technology Stack

| Layer | Technologies | Key Highlights |
|---|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, Radix UI, TanStack Query v5, Zustand v5, Recharts v2 | Sovereign Oxford & Burnished Teal theme (Light & Dark), lazy route splitting, SSE Copilot streaming, PWA offline shell, `QUERY_KEYS` cache sync |
| **Backend** | Node.js (>= 18), Express v4.21, `pg`, JWT + HTTP-only Refresh + 2FA OTP, `ws` v8.18 | Thin-controller layered modules, O(1) indexed WebSocket rooms, `CircuitBreaker`, PostgreSQL-backed `JobQueueService`, Prometheus `/metrics/prometheus`, streaming `.json.gz` snapshots |
| **Authoritative Database** | PostgreSQL 15+ (tested on PostgreSQL 18) | 22 sequential SQL schema scripts (`00`–`22`, 49 live tables including `background_jobs`, `user_sessions`, `system_settings`, `ai_usage_logs`), ACID transactions, procedural triggers |
| **AI Microservice** | Python 3.10+, FastAPI, ChromaDB / local vector corpus, SSE `StreamingResponse` | Permission-aware RAG Copilot (`/copilot/chat` & `/copilot/chat/stream`), Bloom question drafting, NLP complaint triage, risk prediction, CSP timetable optimizer, exam proctoring scorer |
| **Observability & DevOps** | Prometheus (`infrastructure/monitoring/prometheus.yml`), Winston, Supertest/Jest, Oxlint/ESLint | OpenMetrics endpoint (`GET /metrics/prometheus`), distributed `X-Request-ID`, CI pipeline (`.github/workflows/ci.yml`) |

---

### Repository Structure
```
unismart-ai/
├── frontend/                   # React 19 + Vite 8 SPA (pages, features/timetable, components/ai, hooks, lib, store, routes, styles)
├── backend/                    # Express v4.21 API (config, middleware, websocket, services, utils, modules/*, tests)
├── ai-service/                 # Python FastAPI AI microservice (app/api/v1/*, app/services/*, app/evaluation/*, test_ai_layer.py)
├── database/                   # PostgreSQL schema scripts (00–22), migrations, seeds, ERD diagrams, and gzip backup directory
├── docs/                       # Complete FYP & engineering documentation + UNISMART_AI_MASTER_PROJECT_DOCUMENT.md
├── infrastructure/             # Docker & Prometheus monitoring configuration
└── package.json                # Root workspace scripts (dev, lint, build, test)
```

---

### Core User Roles & Implemented Portals
- **Student (`/student/*`)**: Dashboard, Enrolled Courses, Weekly Timetable, Attendance Logs, Assessments, Grades/Transcript, Fee Challans, Grievances, Notifications inbox, and streaming AI Copilot drawer.
- **Teacher (`/teacher/*`)**: Dashboard, Assigned Classes, Attendance Roll Call (with statutory <75% threshold notifications), Assessments & Grading, Bloom's Taxonomy Question Bank & AI Draft Generator, Announcements, and Live Exam Proctoring Telemetry.
- **Department Admin (`/dept-admin/*`)**: Scoped Department Cockpit, Courses, Class Sections, Faculty Workload & Details, Student Roster, Timetable Collision Studio (`/dept-admin/timetable`), Exam Datesheets, AI Proctoring, AI Risk Intelligence, and Grievance Desk.
- **Super Admin (`/admin/*`)**: Executive Cockpit & Decision Simulator (`/admin`), Students/Teachers Directory, Academics, University Master Timetable Studio, Exams Desk, AI Exam Proctoring, AI Risk Intelligence, Users & RBAC Roles, System Control & Observability (`system-page.jsx`: feature flags, threshold rules, streaming `.json.gz` backups/restore, durable background jobs monitor, WebSocket/CircuitBreaker metrics), and Audit Logs.

---

### Quick Start & Verified Commands

#### Prerequisites
- Node.js >= 18.0.0 (`npm >= 9.0.0`)
- Python >= 3.10
- PostgreSQL >= 15

#### Installation & Environment
```bash
npm install
cd ai-service && pip install -r requirements.txt && cd ..
```
Configure `backend/.env`, `ai-service/.env`, and `frontend/.env` from `.env.example` templates.

#### Schema Migration & Seeding
```bash
npm run db:migrate --workspace=backend
npm run db:seed --workspace=backend
```

#### Running Locally
```bash
# Run frontend (Vite :5173) and backend (Express :5000)
npm run dev

# Run Python FastAPI AI microservice (:8000)
npm run dev:ai

# Or start all three concurrently
npm run dev:all
```

#### Linting, Building & Automated Tests
```bash
npm run lint                 # Frontend (oxlint) + Backend (eslint)
npm run build:frontend       # Vite production build
npm run test:backend         # Jest + Supertest suite (13 suites, 148 tests)
npm run test:ai              # Python AI layer & offline eval suite (9 checks)
node frontend/src/tests/routes/app-contracts.test.mjs
```

---

### Defense Positioning
> [!NOTE]
> **DEFENSE MESSAGE**  
> "UniSmart AI integrates a deterministic university ERP backed by PostgreSQL with a fault-isolated, permission-aware AI decision support layer. Every AI workflow enforces role-scoped context assembly, streaming transparency, circuit-breaker graceful degradation, human-in-the-loop approval, and immutable security auditing."
