# Monitoring, Telemetry & Logging Specification

## 1. Structured Logging Architecture

### 1.1 Backend Logging (Winston)
The Node.js backend uses **Winston** to emit JSON-formatted logs to standard output and rotating log files:
- `logs/combined.log`: All events >= `info` level.
- `logs/error.log`: Errors and critical exceptions >= `error` level.

#### JSON Log Entry Format:
```json
{
  "timestamp": "2026-10-15T09:30:14.210Z",
  "level": "info",
  "message": "Attendance session recorded",
  "requestId": "req_8f14a89c",
  "userId": 5,
  "role": "teacher",
  "sectionId": 101,
  "durationMs": 42
}
```

### 1.2 AI Service Logging (Loguru)
The Python FastAPI microservice uses **Loguru** to record inference duration, prompt token counts, and retrieval similarity scores.

---

## 2. Health Check Telemetry Endpoints
- **Backend Health**: `GET /api/v1/health`
  - Verifies PostgreSQL database connectivity (`SELECT 1;`) and returns pool stats (active clients, idle clients).
- **AI Service Health**: `GET /api/v1/health` (Port 8000)
  - Verifies ChromaDB collection responsiveness and LLM API reachability.
