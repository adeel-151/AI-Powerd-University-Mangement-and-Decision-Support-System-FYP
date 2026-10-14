# Backend Architecture

## 1. Overview
The **UniSmart AI** backend is built on **Node.js (v18+)** and **Express.js (v5)**. It acts as the mission-critical core of the platform, orchestrating relational database transactions, enforcing security boundaries, emitting real-time events, and acting as an authorized gateway to the AI service.

---

## 2. Layered Architecture Pattern

The backend strictly adheres to a clean layered design pattern to ensure separation of concerns:

```
+-------------------------------------------------------------------------------+
|                               ROUTING LAYER                                   |
|           src/routes/v1/*.routes.js (Resource routes, URL mounting)           |
+-------------------------------------------------------------------------------+
                                       |
                                       v
+-------------------------------------------------------------------------------+
|                             MIDDLEWARE LAYER                                  |
|     authenticate -> authorizeRole -> authorizeObjectOwnership -> validate    |
+-------------------------------------------------------------------------------+
                                       |
                                       v
+-------------------------------------------------------------------------------+
|                            CONTROLLER LAYER                                   |
|     Thin controllers: unwrap req, invoke service, send standardized envelope  |
+-------------------------------------------------------------------------------+
                                       |
                                       v
+-------------------------------------------------------------------------------+
|                             SERVICE LAYER                                     |
|    Business rules, validation logic, transaction coordination, event triggers |
+-------------------------------------------------------------------------------+
                                       |
                   +-------------------+-------------------+
                   |                                       |
                   v                                       v
+------------------------------------+   +--------------------------------------+
|          REPOSITORY LAYER          |   |          INTEGRATION CLIENTS         |
|  Direct SQL queries via pg pool,   |   |   AI Service Client, WebSocket Hub,  |
|  parameterized statements, joins   |   |   Audit Service, Mailer Service      |
+------------------------------------+   +--------------------------------------+
                   |
                   v
+------------------------------------+
|           POSTGRESQL 15+           |
+------------------------------------+
```

---

## 3. Layer Responsibilities & Rules

### 3.1 Controllers (Thin Controllers)
- **Role**: Extract request parameters, query strings, and body payloads; invoke corresponding service methods; return HTTP response using the unified standard response envelope (`src/utils/api-response.js`).
- **Rule**: Controllers must **never** contain raw SQL queries or complex business logic calculations.

### 3.2 Services (Business Domain Core)
- **Role**: Execute domain use cases (e.g. check timetable conflicts, calculate GPA, determine 75% attendance threshold). Orchestrate multi-step operations using database transaction helpers (`src/database/transaction.js`).
- **Rule**: Services are transport-agnostic; they do not manipulate Express `req` or `res` objects directly.

### 3.3 Repositories (Data Access Layer)
- **Role**: Encapsulate all direct database communication using the PostgreSQL connection pool (`src/config/database.js`).
- **Rule**: Every query must use parameterized values (`$1, $2, ...`). SQL string concatenation is strictly banned.

---

## 4. Standard API Response Envelope
All API endpoints return JSON following a consistent contract:

### Success Response:
```json
{
  "success": true,
  "requestId": "req_8f14a89c-7d9a-4d3b",
  "data": {
    "sectionId": "sec_101",
    "courseName": "Data Structures & Algorithms",
    "attendancePercentage": 82.5
  },
  "meta": {
    "page": 1,
    "limit": 20,
    "totalCount": 45
  }
}
```

### Error Response:
```json
{
  "success": false,
  "requestId": "req_8f14a89c-7d9a-4d3b",
  "error": {
    "code": "TIMETABLE_ROOM_CONFLICT",
    "message": "Room 'Lab 301' is already booked for section 'CS-201' during slot 09:00 - 10:30 on Monday.",
    "details": {
      "conflictingSection": "CS-201",
      "slot": "09:00 - 10:30",
      "room": "Lab 301"
    }
  }
}
```
