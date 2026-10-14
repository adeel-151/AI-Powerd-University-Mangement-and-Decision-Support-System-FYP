# Anticipated Viva Defense Questions & Model Answers

This document prepares the project team for questions commonly posed by external examiners and academic defense panels.

---

### Q1: Why did you choose PostgreSQL over MongoDB for a university management system?
**Model Answer**:
*"University management is fundamentally relational and requires strict transactional integrity. Relationships between users, courses, sections, enrollments, attendance records, and exams are tightly coupled. PostgreSQL provides native ACID transaction guarantees, multi-table foreign keys, and composite unique constraints (such as preventing duplicate attendance per session). In a NoSQL document database like MongoDB, preventing duplicate multi-field states or cascading referential consistency would require complex, error-prone application-level code without engine-level guarantees."*

---

### Q2: How does your AI Copilot prevent hallucinating university regulations?
**Model Answer**:
*"We employ a three-tier groundedness architecture: First, we use Retrieval-Augmented Generation (RAG) rather than fine-tuning; the model answers strictly from verified university policy text chunks retrieved from ChromaDB. Second, we configure the LLM temperature to 0.2 to enforce deterministic output. Third, our system prompt enforces a negative constraint: if the similarity score between the query and retrieved chunks is below 0.70, the model is strictly forbidden from extrapolating and must output a verified referral to the department coordinator."*

---

### Q3: What prevents a student from using prompt injection to extract confidential exam questions from the AI Copilot?
**Model Answer**:
*"We enforce security at two independent layers: First, in the Node.js backend, the caller's JWT is decoded and verified. The backend passes the verified user role (`student`) to the AI microservice. Second, the Python AI service constructs an explicit metadata filter in ChromaDB (`visibility_level: ["public", "student"]`). This means confidential examination drafts or administrative documents are mathematically excluded from the vector search space before the prompt is even assembled. Even if a prompt injection attempts to override system instructions, the confidential text is not present in the LLM's context window."*

---

### Q4: If the external OpenAI API goes down or is rate-limited, does the university stop functioning?
**Model Answer**:
*"No. One of our foundational architectural decisions was the complete decoupling of the core academic ERP from the AI microservice. The Node.js and Express backend communicates with the Python AI service via internal HTTP contracts with 5-second timeouts and fallback circuit breakers. If the AI service is unreachable, only AI-assisted features (like the conversational copilot) show an informative offline banner, while 100% of core operational features—taking attendance, grading, timetable scheduling, and grievance submissions—remain fully operational."*

---

### Q5: How do you prevent Insecure Direct Object References (IDOR) where a student modifies the URL to view another student's grades?
**Model Answer**:
*"We enforce object-level authorization on the server. Our middleware does not rely solely on route parameters passed in the URL. If the user's role is `student`, the backend automatically overrides the requested target ID with `req.user.studentId` extracted from the cryptographically verified JWT token. A student cannot view another student's record regardless of what ID they submit in the HTTP request."*
