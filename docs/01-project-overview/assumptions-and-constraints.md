# Assumptions & Constraints

## 1. Assumptions

### 1.1 Technical Assumptions
1. **Host Environment**: The deployment environment supports modern containerization (Docker) or Node.js 18+, Python 3.10+, and PostgreSQL 15+.
2. **Connectivity**: Clients possess reliable internet or university intranet connectivity with support for standard HTTP/HTTPS and WebSocket protocols.
3. **Browser Compatibility**: Users access the frontend using modern evergreen web browsers (Google Chrome 110+, Mozilla Firefox 110+, Microsoft Edge 110+, Safari 16+) with ECMAScript 2022+ support.
4. **LLM Provider Availability**: When utilizing cloud LLMs (such as OpenAI GPT-4o / GPT-3.5), an active API key with sufficient quota is provided. Alternatively, a local OpenAI-compatible endpoint (such as Ollama or vLLM) is configured for offline air-gapped environments.

### 1.2 Institutional & Domain Assumptions
1. **Academic Calendar**: The university operates on a semester or term system with distinct academic sessions, start/end dates, and credit-hour structures.
2. **Attendance Policy**: The statutory minimum attendance threshold for examination eligibility is assumed to be 75% (configurable per department).
3. **Identity Verification**: Initial enrollment of students and hiring of teachers is validated through the university admissions/HR office before account provisioning.

---

## 2. Constraints

### 2.1 Architectural & Technical Constraints
1. **Relational Database Exclusivity**: PostgreSQL is the mandatory relational database. No NoSQL/document databases (such as MongoDB) are used for transactional data to ensure strict ACID compliance, foreign key integrity, and relational joins.
2. **Decoupled AI Microservice**: The AI pipeline is isolated in a standalone Python FastAPI service. The Node.js core backend communicates with it via a strict internal HTTP contract with timeout fallbacks, ensuring zero downtime for core ERP functions during AI service downtime.
3. **Stateless Backend APIs**: The Node.js Express API is stateless, relying on JWT bearer tokens for authentication, facilitating horizontal scaling.

### 2.2 Security & Ethical Constraints
1. **Permission-Bounded RAG Retrieval**: Under no circumstances may the AI service retrieve, summarize, or disclose student transcripts, private disciplinary cases, or unreleased exam keys to unauthorized users.
2. **Human-in-the-Loop Governance**: AI-generated assessment questions, complaint priority suggestions, and early-warning retention risk scores are strictly advisory. Final academic and disciplinary decisions require explicit human authorization.
3. **Zero Secrets in Git**: No production passwords, secret keys, or real student PII may be committed to version control. All secrets are passed via environment variables.
