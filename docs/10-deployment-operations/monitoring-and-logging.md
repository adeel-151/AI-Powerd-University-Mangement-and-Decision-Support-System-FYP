# Monitoring and Logging

UniSmart AI provides health probes, Prometheus/OpenMetrics scraping, runtime resilience telemetry, correlated request tracing, and structured logging across both the Node.js API backend and Python FastAPI AI service.

---

## 1. Health & Metrics Endpoints

| Endpoint | Auth Scope | Format | Purpose |
| :--- | :--- | :--- | :--- |
| `GET /health` | Public | JSON | Root liveness/readiness check (PostgreSQL connectivity and process status) |
| `GET /api/v1/health` | Public | JSON | Versioned health probe for gateway & API clients |
| `GET /metrics/prometheus` | Public / Prometheus Scraper | `text/plain` (OpenMetrics) | Prometheus-compatible counter/gauge exposition consumed by Prometheus |
| `GET /api/v1/metrics` | `super_admin` (JWT) | JSON | Runtime system metrics, `aiCircuitBreaker` status, background queue depth, and WS telemetry |
| `GET /api/v1/ai/metrics` | `super_admin`, `dept_admin` | JSON | AI usage logs, response times, and gateway outcomes from `ai_usage_logs` |
| FastAPI `GET /health` | Internal / Scraper | JSON | AI service availability probe on port `8000` |

---

## 2. Prometheus Scrape Configuration

Verified configuration in `infrastructure/monitoring/prometheus.yml`:

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'unismart-backend'
    metrics_path: '/metrics/prometheus'
    static_configs:
      - targets: ['backend:5000']

  - job_name: 'unismart-ai-service'
    metrics_path: '/health'
    static_configs:
      - targets: ['ai-service:8000']
```

---

## 3. Correlated Logging & Resilience Telemetry

- **Correlation IDs (`X-Request-ID`)**: Incoming API requests receive or preserve an `X-Request-ID` header propagated through Winston log entries, standardized API error responses, and outbound calls to FastAPI.
- **Structured Logging**: Configured via `LOG_LEVEL` using Winston in the Express backend and standard structured logging in FastAPI (`ai-service/app/core/config.py`). Sensitive credentials, JWTs, and reset OTPs are excluded from log output.
- **Circuit Breaker State Monitoring**: Express monitors upstream FastAPI health through `aiCircuitBreaker` (`CLOSED`, `OPEN`, `HALF_OPEN`), failing fast to deterministic fallbacks when upstream timeouts or errors cross threshold limits.
- **Background Queue Monitoring**: Long-running jobs (`background_jobs` table managed by `JobQueueService`) expose live states (`pending`, `running`, `completed`, `failed`) in `/admin/system` and emit `job_completed` / `job_failed` notifications over WebSockets.
