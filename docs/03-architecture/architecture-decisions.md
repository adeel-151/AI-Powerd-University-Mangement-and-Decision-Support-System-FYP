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
