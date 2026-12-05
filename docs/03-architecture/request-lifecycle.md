# Request Lifecycle

This document traces the complete end-to-end lifecycle of an HTTP request within **UniSmart AI**, detailing each interceptor, validation stage, transaction boundary, and outbound side-effect.

---

## 1. End-to-End Execution Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Browser (React Client)
    participant Nginx as Reverse Proxy / Gateway
    participant Middle as Express Middleware Stack
    participant Ctrl as Resource Controller
    participant Svc as Business Service
    participant Repo as Data Repository
    participant DB as PostgreSQL Database
    participant WSS as WebSocket Hub
    participant AI as Python AI Microservice

    Client->>Nginx: HTTPS POST /api/v1/attendance (Bearer JWT)
    Nginx->>Middle: Forward with X-Request-ID, Client IP
    Note over Middle: 1. Request ID Tagging<br/>2. CORS & Security Headers (Helmet)<br/>3. Rate Limiter<br/>4. JWT Authenticate (Extract User Context)<br/>5. RBAC & Object Permission Check<br/>6. Schema Validation (Joi/Zod)
    
    Middle->>Ctrl: Validated Request Payload
    Ctrl->>Svc: recordAttendance(teacherId, sectionId, records)
    
    Note over Svc: Verify section ownership & slot validity
    Svc->>Repo: Begin Transaction
    Repo->>DB: BEGIN
    
    Svc->>Repo: Insert Attendance Session & Records
    Repo->>DB: INSERT INTO attendance_sessions...<br/>INSERT INTO attendance_records...
    
    Svc->>Repo: Query Cumulative Attendance Percentages
    Repo->>DB: SELECT student_id, (present_count * 100.0 / total_count)...
    DB-->>Repo: Student Percentages
    
    opt Any Student < 75%
        Svc->>Repo: Insert Warning Notification
        Repo->>DB: INSERT INTO notifications...
        Svc->>WSS: Broadcast Warning Event to Student & HOD
        WSS-->>Client: WebSocket Push Event (Low Attendance Alert)
    end
    
    Svc->>Repo: Commit Transaction
    Repo->>DB: COMMIT
    
    Svc-->>Ctrl: Service Result (Session ID, Summary Stats)
    Ctrl-->>Client: HTTP 201 Created (Standard API Envelope)
```

---

## 2. Detailed Lifecycle Stages

### Stage 1: Ingress & Edge Protection
- Request arrives at the application gateway.
- `request-id.js` attaches a unique UUID (`req_xxxx`) to `req.id` and the response header `X-Request-Id` for distributed log correlation.
- `security-headers.js` (Helmet) sets strict security policies (HSTS, CSP, X-Frame-Options: DENY).
- `rate-limits.js` verifies the client has not exceeded the IP limit (e.g., max 100 requests per minute).

### Stage 2: Authentication & Context Extraction
- `authenticate.js` inspects the `Authorization: Bearer <token>` header.
- Token is verified against `JWT_ACCESS_SECRET`.
- Decoded payload (`userId`, `role`, `departmentId`, `email`) is attached to `req.user`.

### Stage 3: Authorization & Object-Level Checks
- `authorize-role.js` verifies that the caller's role belongs to the allowed set for the route (e.g., `['teacher', 'department_admin']`).
- Route-specific middleware checks object ownership (e.g., verifying `teacher_id` matches the section's allocated faculty member in the database).

### Stage 4: Input Validation
- `validate-request.js` validates `req.body`, `req.params`, and `req.query` against rigid schema definitions.
- If payload validation fails, execution halts immediately and returns HTTP 422 Unprocessable Entity without touching the database.

### Stage 5: Service Execution & ACID Transactions
- Controller delegates to the domain service.
- Multi-step operations invoke `withTransaction(async (client) => { ... })` from `src/database/transaction.js`.
- If any database constraint fails (e.g., foreign key violation, unique constraint conflict), the transaction automatically performs a `ROLLBACK` and throws an `AppError`.

### Stage 6: Event Dispatch, Async Jobs & Audit Logging
- Post-commit side effects execute:
  - Persistent notifications saved to `notifications` table.
  - Real-time targeted events dispatched over O(1) indexed rooms in `websocket/index.js` (`sendToUser`, `sendToDepartment`, `sendToRole`, `sendToRoom`).
  - Asynchronous operations (`?async=true` on risk recalculation or `.json.gz` backup) persist a row in `background_jobs` (`HTTP 202`), run in the background, and push live `job_update` progress frames.
  - Critical mutations recorded immutably in `audit_logs`.

### Stage 7: AI Circuit Breaker, Request Correlation & Egress
- AI requests propagate `X-Request-ID` to FastAPI (`propagate_request_id` middleware), execute inside `aiCircuitBreaker.execute(...)` with deterministic fallbacks if the AI microservice trips OPEN, and support Server-Sent Events (`text/event-stream`) for progressive Copilot replies.
- REST controllers wrap output in `ApiResponse.success(res, data, message, meta)` or pass exceptions to `error-handler.js`.
