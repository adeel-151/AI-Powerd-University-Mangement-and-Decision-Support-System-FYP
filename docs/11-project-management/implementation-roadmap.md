# Implementation Roadmap (6-Phase Plan)

## 1. Roadmap Overview

```
Phase 1: Foundations & Architecture  ====>
Phase 2: Identity & Academic Model   ========>
Phase 3: Core Academic Workflows     ============>
Phase 4: Operations & Scheduling     ================>
Phase 5: AI Microservice & RAG       ====================>
Phase 6: Quality, Viva & Delivery    ========================>
```

---

## 2. Detailed Phase Breakdown

### Phase 1: Foundations & Workspace Setup (Weeks 1–3)
- Project directory structure setup and npm workspaces configuration.
- PostgreSQL database cluster initialization, pool setup, and connection testing.
- Base React 19 + Tailwind v4 + shadcn setup and standard API client.

### Phase 2: Identity, RBAC & University Hierarchy (Weeks 4–7)
- Dual-token JWT authentication (access in memory, refresh in HTTP-only cookie).
- University organizational tree: Faculties, Departments, Programs, Sessions, Courses, Sections, Rooms.
- Role-based route guards and baseline layout shells for 4 user personas.

### Phase 3: Core Academic Workflows (Weeks 8–12)
- Student course enrollment and section allocation.
- Section roll call interface with composite unique constraint preventing duplicates.
- Cumulative attendance calculation and automated threshold alerts (< 75%).
- Assignment creation, file submission uploader, and grading.
- Exam scheduling, marks entry, and GPA/CGPA computation engine.

### Phase 4: Timetable Scheduling & Operations (Weeks 13–16)
- Timetable builder with automated collision detection (room and teacher overlaps).
- Student complaint submission, status tracking, and resolution audit trail.
- Persistent notifications and real-time WebSocket event broadcasting.

### Phase 5: AI Microservice & Decision Support (Weeks 17–20)
- Python FastAPI microservice architecture setup.
- Permission-aware RAG Copilot with ChromaDB and regulatory handbook embeddings.
- Bloom's Taxonomy Question Generator with mandatory teacher review workflow.
- NLP complaint classification and early-warning retention risk scoring.

### Phase 6: Final QA, Documentation & FYP Defense (Weeks 21–24)
- Automated integration and security test suite execution.
- User manuals, technical documentation, and final report compilation.
- Live demo script rehearsal and FYP defense viva preparation.
