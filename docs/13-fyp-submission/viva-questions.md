# Anticipated Viva Defense Questions & Model Answers

This document prepares the project team for the 12 primary questions specified in **Chapter 17.3 of the Master FYP Specification Document**, along with model answers and defense strategies.

---

### Strong Defense Positioning (Master Chapter 17.4)
> [!IMPORTANT]
> **DEFENSE MESSAGE**  
> "The contribution is the integration of a secure university information system with permission-aware AI decision support. The system keeps authoritative institutional records deterministic, while AI is isolated as an assistive layer with explicit controls, evaluation metrics, and human approval."

---

### Q1: Why did you choose Node.js + Express.js for the backend?
**Model Answer**:  
*"Node.js operates on an event-driven, non-blocking asynchronous I/O model that is exceptionally well-suited for I/O-intensive web platforms with high concurrency, such as university portals handling live attendance, grade queries, and WebSocket connections. Express.js provides a minimalist, unopinionated routing layer that gives us full control over custom middleware pipelines (JWT authentication, role enforcement, object-level authorization, and request-id tracing). Furthermore, using JavaScript across both React frontend and Node backend enables code sharing (such as shared validation schemas and data constants) and streamlines full-stack development."*

---

### Q2: Why was PostgreSQL selected for university records?
**Model Answer**:  
*"University management data is deeply relational and requires strict transactional consistency. Academic records involve intricate relational constraints across faculties, departments, courses, sections, enrollments, attendance, and examinations. PostgreSQL provides full ACID compliance, foreign key integrity, and check constraints that prevent orphan records and data anomalies. Crucially, PostgreSQL supports composite unique constraints (for example, guaranteeing that only one attendance record can exist per student per class session) and multi-table transactions (`BEGIN ... COMMIT`), which NoSQL document stores cannot guarantee at the engine level without error-prone application logic."*

---

### Q3: How does your RBAC system prevent unauthorized access?
**Model Answer**:  
*"Our Role-Based Access Control (RBAC) is enforced strictly on the server side at the route and object levels. Client-side route hiding in React is treated purely as UI ergonomics, never as security. Every incoming request must provide a cryptographically verified JSON Web Token (JWT). Middleware decodes the user's role and verifies atomic permissions before the route handler is invoked. Furthermore, we enforce object-level authorization checks to prevent Insecure Direct Object References (IDOR): for instance, a student cannot access another student's academic records simply by substituting an ID in the request parameters, because the controller binds queries to `req.user.studentId`."*

---

### Q4: How do you prevent the AI from seeing data the user cannot access?
**Model Answer**:  
*"We implement permission-aware retrieval at the architectural boundary. The AI microservice has no direct, unauthenticated access to the primary PostgreSQL database. Instead, when a user asks a question, the Node.js/Express backend first authenticates the user, evaluates their permissions, and retrieves only the documents and database records that the specific caller is authorized to view. Only this pre-filtered, authorized context is packaged into the prompt envelope sent to the AI service. If a student queries confidential exam papers or another student's transcript, the backend simply excludes those documents from the retrieval pipeline, making unauthorized data exposure mathematically impossible."*

---

### Q5: What happens when the AI gives an incorrect answer?
**Model Answer**:  
*"We adhere strictly to our core design principle: 'AI-assisted, not AI-authoritative'. First, our prompting pattern uses Retrieval-Augmented Generation (RAG) with a low temperature (0.2) and strict negative constraints: if the relevant information is absent from the retrieved university context, the model is instructed to explicitly state that the answer is unavailable rather than hallucinating. Second, the user interface clearly displays source citations and confidence indicators. Third, and most importantly, under our AI Safety Rule, no AI output can ever silently mutate academic records, publish grades, or execute punitive disciplinary actions. High-stakes workflows always mandate deterministic human review and approval."*

---

### Q6: How do you evaluate AI performance?
**Model Answer**:  
*"We evaluate our AI capabilities across six concrete engineering metrics defined in Chapter 7.5 of our technical specification:  
1. **Groundedness**: The percentage of factual response content directly supported by retrieved context.  
2. **Task Success**: The percentage of evaluated user prompts that satisfy the user's intended goal.  
3. **False-Answer Rate**: The frequency of confident model answers unsupported by authorized institutional documents.  
4. **Human Acceptance**: Faculty and admin approval ratings for AI-generated assessment questions and complaint categorizations.  
5. **Latency**: End-to-end response time from user prompt to complete answer.  
6. **Permission Safety**: Zero-tolerance requirement for unauthorized data disclosure under adversarial prompt injection testing."*

---

### Q7: Why is a separate AI service used?
**Model Answer**:  
*"Decoupling the AI service as an independent Python FastAPI application provides architectural isolation and resilience. The AI pipeline relies on specialized Python libraries (such as LangChain, ChromaDB, and Sentence-Transformers) that are native to the Python ecosystem. By keeping the core university ERP on Node.js/Express and PostgreSQL, we ensure that resource-intensive embedding operations, LLM network latencies, or third-party API throttling cannot block the event loop or degrade transactional university operations like roll call, fee payments, and timetable lookups."*

---

### Q8: How do you handle timetable conflicts?
**Model Answer**:  
*"The timetable module models timeslots, physical rooms, teacher availability, and student section cohorts as formal constraints. When an administrator creates or generates schedules, our validation engine checks for hard conflicts:  
1. **Room Collisions**: The same physical venue cannot be booked for overlapping timeslots.  
2. **Teacher Overlaps**: An instructor cannot be assigned to two classes simultaneously.  
3. **Cohort Clashes**: A student section cannot be scheduled for two concurrent lectures.  
The system detects conflicts before persistence, highlights overlapping slots in the interface, and provides ranked conflict-free alternatives."*

---

### Q9: How do transactions and database constraints protect academic data?
**Model Answer**:  
*"In an educational institution, data integrity is paramount. Multi-step operations—such as submitting an entire section's attendance roll call, finalizing end-semester marks, or enrolling a student into multiple course sections—are wrapped in PostgreSQL ACID transactions. If any single step fails (for instance, an invalid student ID or network glitch midway through a 50-student batch), the entire transaction rolls back cleanly, preventing partial or corrupted data. Foreign key constraints with `ON DELETE RESTRICT` protect against orphan records, and database check constraints enforce valid grade ranges (0–100) and attendance values."*

---

### Q10: How would you scale the system if the university had many concurrent users?
**Model Answer**:  
*"Our architecture is designed for horizontal scalability:  
1. **Stateless API Layer**: The Node.js/Express backend maintains no session state in memory (relying on cryptographic JWTs and Redis for session blacklisting), allowing multiple API instances to run behind an NGINX load balancer.  
2. **Database Optimization**: We utilize PostgreSQL connection pooling (`pg-pool`) to manage database connections efficiently, implement database indexes on high-frequency lookup fields (roll numbers, course codes, timestamps), and can separate read replicas for analytics queries.  
3. **Static & Media Delivery**: The React client is pre-rendered and served from global CDN edge caches (Vercel/Cloudflare).  
4. **Asynchronous Tasks**: Heavy operations (such as bulk email/SMS dispatch or document embedding) are offloaded to background worker queues."*

---

### Q11: What is your fallback when the AI provider is unavailable?
**Model Answer**:  
*"We implement circuit breaker patterns with short HTTP request timeouts (5 seconds) between the Node.js backend and the Python AI service. If the AI provider suffers an outage or rate-limiting, the backend gracefully catches the error and returns a structured response indicating the AI copilot is temporarily in maintenance mode. 100% of core university functionality—taking attendance, grading assignments, checking timetables, submitting complaints, and running administrative reports—operates normally without interruption."*

---

### Q12: Which feature demonstrates the strongest research/engineering contribution?
**Model Answer**:  
*"The strongest engineering contribution is our **Permission-Aware Retrieval Architecture for University AI**. Most generative AI implementations either act as generic public chatbots or grant the model unmitigated access to a document corpus. We solved the problem of applying strict institutional Role-Based Access Control to Retrieval-Augmented Generation: the Node.js business tier inspects the user's role and permissions, scopes the retrieval space to authorized academic records, passes only safe context to the model, and validates the output before rendering. This proves how modern probabilistic AI can be safely and ethically embedded into mission-critical, deterministic enterprise software."*
