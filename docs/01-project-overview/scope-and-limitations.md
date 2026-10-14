# Scope & Limitations

## 1. Project Scope

### 1.1 In-Scope Capabilities
UniSmart AI encompasses the following operational and technological boundaries:

1. **Academic Organization Management**:
   - Hierarchical management of Faculties, Academic Departments, Undergraduate/Postgraduate Programs, Semesters/Sessions, Courses, Sections, and Physical Lecture/Lab Rooms.
2. **User Roles & Identity Governance**:
   - Four distinct user classes: Student, Teacher, Department Admin (HOD/Coordinator), and Super Admin (System Administrator/Registrar).
   - JWT-based authentication with refresh token rotation, password hashing, and role-based route guards.
3. **Core Academic Management**:
   - Student course enrollment and section allocation.
   - Real-time section attendance tracking with automated threshold alerting (< 75%).
   - Assignment authoring, submission uploads, rubrics, and grading.
   - Question bank management, exam authoring, marks entry, and GPA/CGPA computation.
4. **Institutional Operations**:
   - Timetable creation with automated validation against room, instructor, and batch conflicts.
   - Student grievance/complaint lodging, assignment, lifecycle tracking, and status audit trail.
   - Broadcast announcements (university-wide, department-wide, or section-specific).
   - Real-time in-app notifications delivered via WebSockets and persistent database records.
5. **AI-Powered Capabilities**:
   - Retrieval-Augmented Generation (RAG) Copilot for policy Q&A and syllabus queries.
   - AI Assessment Question Generator mapped to Bloom's Taxonomy.
   - Automated NLP complaint categorization and urgency scoring.
   - Attendance and academic performance early-warning risk indicators.
6. **Governance & Auditability**:
   - Tamper-evident, append-only audit logging for sensitive academic actions (grade changes, role updates).
   - High-contrast responsive web UI accessible on desktop, tablet, and mobile browsers.

---

### 1.2 Out-of-Scope Capabilities
To maintain project focus, feasibility, and high academic quality within the FYP timeframe, the following are deliberately designated out of scope:

1. **Financial Accounting & Fee Billing**:
   - Integration with bank payment gateways, micro-finance APIs, tuition fee vouchers, and payroll disbursements.
2. **Physical Biometric Hardware Drivers**:
   - Direct hardware firmware drivers for fingerprint/RFID turnstiles. Attendance is recorded via the authenticated web interface.
3. **Hostel & Fleet Logistics**:
   - Dormitory room allocation and university bus transport tracking.
4. **Autonomous AI Decision Authority**:
   - The AI service does **not** possess autonomous authority to suspend students, modify final grades, or debar individuals without human administrative approval.
5. **Mobile Native App Store Deployment**:
   - iOS/Android App Store binaries (the platform delivers full responsive web support via Progressive Web App principles instead).

---

## 2. Limitations

### 2.1 Technical Limitations
- **LLM Rate Limits & Latency**: AI inference speed depends on underlying LLM API quotas (e.g., OpenAI/local Ollama). Network latency spikes outside the university LAN may affect AI response times, though core ERP operations remain unaffected.
- **RAG Knowledge Freshness**: The AI Copilot's institutional knowledge reflects documents embedded in ChromaDB. When new university regulations are gazetted, an administrator must trigger a document re-indexing job.
- **Local Storage Limitations**: For the initial prototype, file uploads (assignments, submitted PDFs) are stored locally with structured filesystem paths rather than cloud S3 object stores.

### 2.2 Operational & Policy Limitations
- **Synthetic Data for Development**: For privacy reasons (FERPA/institutional privacy compliance), development and demonstration utilize realistic synthetic student and faculty records rather than live production university databases.
- **Single Institutional Cluster**: Designed for a single university institution with multiple faculties, rather than multi-tenant cross-university SaaS hosting.
