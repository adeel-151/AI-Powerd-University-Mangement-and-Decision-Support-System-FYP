# Backend Architecture

## 1. Overview
The **UniSmart AI** backend is built on **Node.js (>=18)** and **Express.js (`^4.21.2`)**. It orchestrates relational PostgreSQL transactions, enforces JWT + RBAC + object-level authorization boundaries, delivers targeted WebSocket events via O(1) room maps, manages durable asynchronous background jobs, and proxies permission-scoped AI calls through a circuit breaker.

---

## 2. Layered & Modular Architecture

```
+-------------------------------------------------------------------------------+
|                          HTTP / SSE / WEBSOCKET INGRESS                       |
|      Helmet -> HPP -> CORS -> Rate Limit -> Idempotency -> X-Request-ID       |
+-------------------------------------------------------------------------------+
                                       |
         +-----------------------------+-----------------------------+
         |                                                           |
         v (REST / SSE /api/v1/*)                                    v (WS /ws)
+-----------------------------------+            +------------------------------+
|        MIDDLEWARE & ROUTERS       |            |        WEBSOCKET HUB         |
|  authenticate -> authorizeRole -> |            |  8s First-Frame JWT Auth ->  |
|  scopeDepartment -> validate      |            |  O(1) User/Role/Dept/Room Maps|
+-----------------------------------+            +------------------------------+
         |
         v
+-------------------------------------------------------------------------------+
|                        CONTROLLER & SERVICE LAYER                             |
|   Thin Controllers -> Domain Services (withTransaction) -> JobQueueService    |
+-------------------------------------------------------------------------------+
         |                                       |
         v                                       v
+-----------------------------------+   +---------------------------------------+
|         REPOSITORY LAYER          |   |      RESILIENT EXTERNAL CLIENTS       |
|  Parameterized SQL via pg Pool    |   |  aiCircuitBreaker -> FastAPI (:8000)  |
|  (Non-fatal error recovery)       |   |  Winston Logger + Prometheus /metrics |
+-----------------------------------+   +---------------------------------------+
         |
         v
+-----------------------------------+
|      POSTGRESQL 18 (49 Tables)    |
+-----------------------------------+
```

---

## 3. Core Services & Reliability Components
1. **PostgreSQL Connection Pool (`src/database/pool.js`)**: Configured `pg` pool (`max: 20`, idle timeout `30s`) with graceful idle-error logging (no abrupt `process.exit(-1)` crash on transient blips) and clean `closePool()` shutdown.
2. **Circuit Breaker (`src/utils/circuit-breaker.js`)**: `aiCircuitBreaker` transitions `CLOSED -> OPEN -> HALF_OPEN` after consecutive FastAPI failures, immediately routing requests to deterministic fallbacks during outages while exposing `state` and `totalTrips` to Prometheus and Admin metrics.
3. **Durable Background Job Queue (`src/services/job-queue.service.js`)**: Persists asynchronous tasks (`risk_recalculation`, `database_backup`) to PostgreSQL `background_jobs` with memory fallback, returns `HTTP 202 Accepted`, tracks progress (`0-100%`), and broadcasts `job_update` WebSocket events.
4. **Streaming Gzip Backups (`src/modules/system/backup.service.js`)**: Streams JSON row batches per table through `zlib.createGzip()` into atomic `.json.gz` files (`~95%` compression) and supports FK-ordered transactional merge/replace restores.
5. **Prometheus Observability (`src/middleware/metrics.middleware.js` & `src/modules/system/metrics.routes.js`)**: Exposes JSON cluster metrics (`GET /api/v1/metrics`) and Prometheus/OpenMetrics text exposition (`GET /metrics/prometheus`, `GET /api/v1/metrics/prometheus`).

---

## 4. Standard API Response Envelope
All REST JSON endpoints return a standardized structure (`src/utils/api-response.js`):

### Success Response:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": {
    "requestId": "c1f8a92e-..."
  }
}
```

### Error Response:
```json
{
  "success": false,
  "error": {
    "code": "TIMETABLE_ROOM_CONFLICT",
    "message": "Room conflict detected for selected time slot."
  },
  "meta": {
    "requestId": "c1f8a92e-..."
  }
}
```
