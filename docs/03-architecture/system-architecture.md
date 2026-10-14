# System Architecture and Technical Design

This document details the multi-tier system architecture, frontend and backend layout, design rules, real-time mechanisms, AI service boundaries, and request flows in **UniSmart AI**, strictly reflecting **Chapter 8 of the Master FYP Specification Document**.

---

## 1. Logical Architecture (Master Chapter 8.1)
The architecture separates presentation, business logic, data, and AI services. This allows the Node.js/Express backend to remain the authoritative policy engine while the AI layer handles natural-language or model-based tasks.

```
Browser / React Client
       │
       │ HTTPS / JSON / WebSocket
       ▼
Node.js + Express.js API Gateway + Business Services
       │      │      │      │
       │      │      │      └─► Notification / WebSocket Hub
       │      │      └────────► Audit / Logging
       │      └───────────────► PostgreSQL (Authoritative Relational Store)
       └──────────────────────► AI Orchestrator
                                     │
                                     ├─► LLM Provider / Model
                                     └─► Retrieval Store / Embeddings
```

---

## 2. Frontend Architecture (Master Chapter 8.2)

| Layer | Recommended Responsibility |
|---|---|
| **Pages** | Route-level screens such as Student Dashboard, Teacher Course, Admin Analytics. |
| **Components** | Reusable UI elements, forms, tables, dialogs, cards, charts. |
| **Hooks** | Data fetching, auth state, WebSocket events, local UI behavior. |
| **API Client** | Centralized Axios/fetch wrapper, headers, error mapping, token handling. |
| **State/Data** | TanStack Query for server state; lightweight local state for UI interactions. |
| **Validation** | Schema validation for form inputs and API payloads. |
| **Routing** | Role-aware protected routes and route guards. |

---

## 3. Node.js + Express.js Backend Structure (Master Chapter 8.3)
```
src/server.js
src/config/
src/middleware/
src/routes/
src/controllers/
src/services/
src/repositories/
src/models/
src/modules/auth/
src/modules/users/
src/modules/university/
src/modules/academics/
src/modules/attendance/
src/modules/assessments/
src/modules/exams/
src/modules/timetable/
src/modules/complaints/
src/modules/notifications/
src/modules/analytics/
src/modules/ai/
src/modules/audit/
```

---

## 4. Backend Design Rules (Master Chapter 8.4)
- **Handlers / Controllers**: Parse requests and return responses; business rules live in services.
- **Repositories**: Isolate database access from business logic.
- **DTOs**: Prevent direct exposure of database structures.
- **Validation**: Validation runs before business operations.
- **Transactions**: Transactions are used for multi-step writes that must remain consistent.
- **Authorization**: Every privileged endpoint has explicit authorization checks.
- **Structured Logs**: Structured logs carry request IDs for tracing.

---

## 5. Real-Time Architecture (Master Chapter 8.5)
Use WebSockets for notification and live-status events. The server authenticates the connection, associates it with a user/session, and publishes only events that the recipient is authorized to receive. The database remains the source of truth; WebSocket messages are delivery mechanisms, not authoritative records.

---

## 6. AI Service Boundary (Master Chapter 8.6)
The AI component is a separate service, implemented as a Python FastAPI application. The service accepts a narrow contract from the Node.js/Express backend, such as:
- `generate_question`
- `classify_complaint`
- `answer_grounded_query`
- `score_risk`

The Node.js/Express backend remains responsible for authentication, permission checks, persistence, and final action authorization.

---

## 7. Recommended Request Flow: AI Assistant (Master Chapter 8.7)
1. **User submits a question** via the React client.
2. **React sends an authenticated request** to Node.js + Express.js with the user's JWT.
3. **Node.js + Express.js validates identity** and evaluates role permissions.
4. **Node.js + Express.js retrieves permitted records / documents** from PostgreSQL or the local corpus.
5. **Node.js + Express.js sends only permitted context** to the AI microservice.
6. **AI service generates a response** under defined system safety instructions and low-temperature constraints.
7. **Node.js + Express.js validates the response envelope** and logs interaction metadata in `audit_logs`.
8. **React displays the response** with confidence and institutional source citations.
