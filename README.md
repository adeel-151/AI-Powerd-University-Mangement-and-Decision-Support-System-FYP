# UniSmart AI
## AI-Powered University Management & Decision Support System

> **Final Year Project (FYP) | Academic Year 2026**  
> Complete Project Proposal + SRS + Technical Design Specification

---

### Project Positioning
A unified digital university platform that combines academic administration, role-based portals, real-time communication, analytics, and responsible AI assistance into one extensible system.

> [!IMPORTANT]
> **SCOPE PRINCIPLE**  
> The project should prioritize a small number of deeply implemented workflows over a large number of superficial screens. Every AI feature must have a clear user benefit, traceable data source, and human-review path where decisions can affect students.

---

### Master Project Documentation
The complete, authoritative 31-page FYP specification (Chapters 1–20 and Appendices A–C) is available at:
👉 **[Master Project Document](docs/UNISMART_AI_MASTER_PROJECT_DOCUMENT.md)**  
👉 **[Documentation Chapter Index](docs/README.md)**

---

### Proposed Technology Stack

| Layer | Technologies | Rationale |
|---|---|---|
| **Frontend** | React.js, Tailwind CSS, shadcn/ui, TanStack Query | Modern, reactive component tree with optimistic updates and accessible UI primitives. |
| **Backend** | Node.js + Express.js REST API, JWT, RBAC, WebSockets | Event-driven non-blocking I/O for concurrent requests and bidirectional real-time alerts. |
| **Authoritative Database** | PostgreSQL 15+ | Authoritative relational database enforcing foreign keys, constraints, transactions, and referential integrity. |
| **AI Layer** | Python FastAPI, LangChain, ChromaDB, Sentence-Transformers | Decoupled LLM-powered assistant + predictive/optimization services with permission-aware retrieval. |

---

### Project Structure (Appendix A)
```
unismart-ai/
├── frontend/             # React application (components, pages, features, hooks, lib, routes)
├── backend/              # Node.js + Express.js API (config, middleware, routes, controllers, services, modules)
├── ai-service/           # AI orchestration service (app, prompts, retrieval, evaluation)
├── database/             # PostgreSQL migrations, seeds, and schema docs
├── docs/                 # Complete 20-chapter FYP documentation and master specification
│   └── UNISMART_AI_MASTER_PROJECT_DOCUMENT.md  # Definitive 31-page master document
├── tests/                # Automated unit, integration, API, security, and acceptance tests
├── infrastructure/       # Container, Docker Compose, and deployment scripts
├── scripts/              # Setup, seeding, and maintenance utilities
└── README.md
```

---

### Core User Roles
- **Student**: Personalized dashboard, enrolled courses, timetable, attendance percentages, assessments/grades, complaints, grounded AI Copilot, in-app notifications.
- **Teacher**: Assigned courses/sections, attendance roll call marking, assignments/exams, question-bank with draft AI question generation, student performance insights, announcements.
- **Department Admin**: Department-level dashboard, student & teacher directories, course & section offerings, timetable conflict resolution & scheduling, grievance triage, department analytics.
- **Super Admin**: University overview, faculties & departments, user provisioning & RBAC assignments, tamper-evident audit logs, system health telemetry, AI governance, global configuration.

---

### Recommended Build Order (Appendix B)
1. Set up React, Node.js, Express.js, and PostgreSQL, migrations, and local environment.
2. Implement auth + RBAC before business modules.
3. Create university structure tables and seed data.
4. Build student/teacher dashboards with real API data.
5. Implement attendance + notifications.
6. Implement assessments/results.
7. Implement complaints + real-time updates.
8. Add analytics.
9. Add AI Copilot behind a feature flag.
10. Add teacher-reviewed question generation.
11. Add classifier/prediction/timetable assistance.
12. Complete security tests, deployment, documentation, and defense rehearsal.

---

### Quick Start

#### Prerequisites
- Node.js >= 18.0.0
- Python >= 3.10
- PostgreSQL >= 15
- npm >= 9.0.0

#### Installation
```bash
# 1. Install root, backend, and frontend dependencies
npm install

# 2. Install Python AI service dependencies
cd ai-service
pip install -r requirements.txt
cd ..

# 3. Configure environment variables
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
cp ai-service/.env.example ai-service/.env
```

#### Running Locally
```bash
# Run frontend and backend concurrently
npm run dev

# Run AI service
npm run dev:ai
```

#### Using Docker
```bash
docker-compose up -d
```

---

### Defense Positioning (Chapter 17.4)
> [!NOTE]
> **DEFENSE MESSAGE**  
> "The contribution is the integration of a secure university information system with permission-aware AI decision support. The system keeps authoritative institutional records deterministic, while AI is isolated as an assistive layer with explicit controls, evaluation metrics, and human approval."
