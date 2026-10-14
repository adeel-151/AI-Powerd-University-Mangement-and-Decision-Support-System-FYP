# FYP Presentation Defense Slide Deck Outline

This outline structures the slide deck for the formal FYP defense before the external examination panel (Estimated duration: 15–20 minutes + Q&A).

---

## Slide 1: Title Slide
- Project Title: **UniSmart AI**
- Subtitle: *AI-Powered University Management & Decision Support System*
- Presenters: Student Names & Registration Numbers
- Supervisor: Supervisor Name & Designation
- Department & University Details

## Slide 2: The Challenge in Higher Ed Administration
- Fragmented legacy systems (separate silos for attendance, grading, timetable).
- Delayed detection of at-risk students (< 75% attendance discovered too late).
- Heavy administrative and clerical overhead on teaching faculty.
- Risks of uncurated, hallucination-prone public AI tools.

## Slide 3: Proposed Solution — UniSmart AI
- Unified multi-role web platform (Student, Teacher, HOD, Super Admin).
- Relational ACID transactional core (Node.js + PostgreSQL 15+).
- Decoupled, permission-bounded AI microservice (Python FastAPI + ChromaDB RAG).
- Early-warning retention analytics & clash-free timetable scheduling.

## Slide 4: System Architecture & Technologies
- Multi-tier C4 container diagram.
- Core technologies: React 19, Tailwind v4, Node/Express, PostgreSQL, Python FastAPI, LangChain.
- Key Design Decision: Decoupled architecture guarantees core ERP functions continue if AI is offline.

## Slide 5: Database Engineering
- 28 normalized tables in Third Normal Form (3NF).
- Strict relational constraints: Composite unique keys prevent duplicate attendance and scheduling clashes.
- Mermaid ERD overview.

## Slide 6: Key Innovation: Permission-Aware RAG Copilot
- Problem with generic RAG: Information leakage of confidential exam papers or student transcripts.
- Solution: Two-layer security filtering in ChromaDB metadata ensuring students only retrieve permitted policies.
- Verified citations with document title and page reference.

## Slide 7: Human-in-the-Loop AI Question Generation
- Faculty creates Bloom's Taxonomy-mapped quiz questions in seconds.
- "Draft-by-default" governance: questions require teacher approval before becoming active.

## Slide 8: Decision Support & Timetable Conflict Engine
- Mathematical clash detection: Zero room or teacher collisions allowed.
- Early warning risk index: Composite scoring combining attendance regression and assessment marks.

## Slide 9: Security & Governance
- Dual-token JWT (in-memory access + HTTP-only refresh cookie).
- Object-level authorization preventing IDOR attacks.
- Immutable, append-only `audit_logs` table.

## Slide 10: Live Demonstration (Transition to Live Walkthrough)
- Scenario walkthrough: Teacher roll call -> low attendance alert -> Student Copilot Q&A -> HOD timetable clash prevention.

## Slide 11: Evaluation Results & Benchmarks
- AI groundedness score: **94.2%**.
- 0% data boundary leakage in security test suite.
- P95 response latency < 200ms on core APIs.

## Slide 12: Conclusion & Future Work
- Summary of academic and engineering deliverables achieved.
- Future work: Mobile PWA native push notifications, automated exam room seat allocators.
- Q&A Invitation.
