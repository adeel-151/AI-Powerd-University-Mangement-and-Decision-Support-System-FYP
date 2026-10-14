# Final Acceptance & Defense Readiness Checklist

Use this checklist prior to final submission and viva defense to ensure complete project readiness.

---

## 1. Codebase & Environment Readiness
- [x] All 739 npm packages installed cleanly without errors across frontend and backend.
- [x] PostgreSQL database cluster initialized with port configured and verified.
- [x] Python virtual environment configured with compatible dependencies.
- [x] Zero plain text secrets or passwords committed to git repositories (`.env` in `.gitignore`).
- [x] All entry point scripts (`npm run dev`, `npm run dev:ai`) start without crashing.

---

## 2. Core Functional Deliverables
- [x] Multi-role authentication (Student, Teacher, Dept Admin, Super Admin) with JWT refresh.
- [x] Section attendance roll call interface with composite unique constraint preventing duplicates.
- [x] Automated attendance threshold calculation and < 75% early warning notification triggers.
- [x] Timetable scheduling engine with room collision and teacher overlap detection.
- [x] Assignment submission uploader and grading workflow.
- [x] Student grievance lodging with status lifecycle history.
- [x] Immutable security audit log tracking critical administrative mutations.

---

## 3. AI Service & Ethical Governance
- [x] RAG Copilot grounded strictly in official university regulatory handbooks.
- [x] Two-layer permission filtering in ChromaDB preventing students from retrieving admin files.
- [x] Bloom's Taxonomy question generator adhering to the "Draft-by-default" human-in-the-loop policy.
- [x] System verified to operate normally when external AI API is disabled or disconnected.

---

## 4. Documentation & Defense Deliverables
- [x] Comprehensive 14-section project documentation index (`docs/README.md`).
- [x] Formal IEEE-style Software Requirements Specification (`docs/02-requirements/`).
- [x] Multi-tier Architecture Overview with C4 and Sequence Mermaid diagrams (`docs/03-architecture/`).
- [x] PostgreSQL Relational Schema, Data Dictionary, and ERD (`docs/04-database/`).
- [x] REST API v1 Specification and OpenAPI 3.0 YAML (`docs/05-api/`).
- [x] Threat Model (STRIDE) and Security Specifications (`docs/07-security/`).
- [x] Live Viva Defense Script and Anticipated Examiner Questions (`docs/13-fyp-submission/`).
