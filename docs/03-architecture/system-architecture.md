# System Architecture

## 1. High-Level Architecture Overview

**UniSmart AI** is architected as a modern, decoupled multi-tier web system designed for fault tolerance, strict security boundaries, and high maintainability. The system cleanly segregates frontend presentation, backend business logic & relational transactions, real-time event distribution, and AI intelligence pipelines.

```
+-----------------------------------------------------------------------------------+
|                                PRESENTATION TIER                                  |
|                                                                                   |
|                   React 19 SPA + Tailwind CSS v4 + shadcn/ui                      |
|       (Role-based Dashboards: Student | Teacher | Dept Admin | Super Admin)       |
+-----------------------------------------------------------------------------------+
             | (HTTPS REST / JSON)                            ^ (WSS Events)
             v                                                |
+-----------------------------------------------------------------------------------+
|                             CORE APPLICATION TIER                                 |
|                                                                                   |
|                           Node.js + Express.js API                                |
|  - JWT Authentication & RBAC Middleware       - Timetable Conflict Engine         |
|  - Layered Services & Validation              - Audit Logging Service             |
|  - Real-time WebSocket Server (`ws`)          - AI Gateway Client                 |
+-----------------------------------------------------------------------------------+
         | (Parameterized SQL)                       | (Internal HTTP Contract)
         v                                           v
+-------------------------------+   +-----------------------------------------------+
|          DATA TIER            |   |              INTELLIGENCE TIER                |
|                               |   |                                               |
|       PostgreSQL 15+          |   |            Python FastAPI Microservice        |
|  - 28 Relational Tables       |   |  - LangChain RAG & ChromaDB Vector Store      |
|  - ACID Transactions          |   |  - Bloom's Taxonomy Question Generator        |
|  - Relational Foreign Keys    |   |  - NLP Complaint Triage & Risk Scorer         |
|  - Unique & Check Constraints |   |  - Permission-bounded Document Retriever      |
+-------------------------------+   +-----------------------------------------------+
```

---

## 2. Key Architectural Tenets

### 2.1 Decoupled Micro-Modular Core
The core university operational platform (Node.js + Express + PostgreSQL) is completely decoupled from the AI intelligence layer. If the external LLM provider encounters rate limits, network partitions, or outages, **100% of core academic operations remain fully operational**:
- Teachers can still mark attendance and submit grades.
- Students can view timetables and upload assignments.
- Admins can manage programs and resolve complaints.
The AI endpoints gracefully degrade with informative user alerts rather than catastrophic cascade failures.

### 2.2 Relational Integrity as Single Source of Truth
No unvalidated or contradictory states can enter the system. The PostgreSQL relational schema enforces constraints at the engine level:
- Duplicate attendance records are prevented by composite unique constraints.
- Foreign keys prevent orphan records.
- Transactions guarantee all-or-nothing multi-table operations (e.g., student enrollment batches).

### 2.3 Strict Server-Side Security Boundaries
Frontend guards exist purely to optimize user experience and navigation flow. **All access controls, role checks, and object ownership verifications are rigorously re-validated on the backend server for every request**.

### 2.4 Bidirectional Real-Time Communication
While HTTP REST handles standard CRUD requests, a dedicated WebSocket gateway maintains authenticated persistent channels for instant event broadcasts:
- Urgent low-attendance warnings.
- Real-time timetable conflict notifications.
- Department-wide administrative announcements.
