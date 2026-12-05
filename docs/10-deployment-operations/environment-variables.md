# Environment Variables

Every runtime setting verified from `backend/src/config/env.js`, `ai-service/app/core/config.py`, and `frontend/vite.config.js` is documented below. Never commit `.env` files containing secrets to version control.

---

## 1. Backend API (`backend/.env`)

Verified in `backend/src/config/env.js`:

### Required

| Variable | Description | Example / Notes |
| :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection URI | `postgresql://postgres:password@localhost:5432/unismart_ai` |
| `JWT_ACCESS_SECRET` | Secret key used to sign short-lived access JWTs | High-entropy random string (min 32 chars) |
| `JWT_REFRESH_SECRET` | Secret key used to sign persistent refresh tokens (`user_sessions`) | Distinct high-entropy random string |

### Optional (with Implemented Defaults)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | HTTP & WebSocket (`/ws`) listening port |
| `NODE_ENV` | `development` | Runtime mode (`development`, `test`, `production`) |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Allowed CORS origin for the Vite React client |
| `AI_SERVICE_URL` | `http://localhost:8000` | Base URL for the Python FastAPI AI microservice |
| `AI_SERVICE_SECRET` | *(empty)* | Shared header secret (`X-AI-Service-Secret`) authenticating Express -> FastAPI requests |
| `LOG_LEVEL` | `info` (runtime logger config) | Structured Winston log verbosity (`error`, `warn`, `info`, `debug`) |
| `ACCESS_TOKEN_TTL` | `15m` | Access JWT lifetime |
| `REFRESH_TOKEN_TTL` | `7d` | Refresh JWT session lifetime |
| `STORAGE_PROVIDER` | *(optional)* | External object storage adapter identifier for complaint/evidence uploads |
| `STORAGE_BUCKET` | *(optional)* | Bucket/container name when external storage is enabled |
| `STORAGE_REGION` | *(optional)* | Cloud storage region |
| `STORAGE_ACCESS_KEY` | *(optional)* | Object storage access key |
| `STORAGE_SECRET_KEY` | *(optional)* | Object storage secret key |

---

## 2. FastAPI AI Service (`ai-service/.env`)

Verified in `ai-service/app/core/config.py`:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | Application runtime environment |
| `AI_SERVICE_SECRET` | `""` | Must match backend `AI_SERVICE_SECRET` for authenticated gateway calls |
| `LLM_PROVIDER` | `openai` | Active LLM provider adapter |
| `LLM_API_KEY` | `""` | Provider API key (when blank, grounded deterministic fallbacks handle local eval/resilience) |
| `LLM_MODEL` | `gpt-4` | Model identifier used by provider completions |
| `REQUEST_TIMEOUT_SECONDS` | `30` | Upstream model request timeout enforced alongside backend `aiCircuitBreaker` |
| `LOG_LEVEL` | `info` | AI service logging level |

---

## 3. Frontend Vite Configuration (`frontend/vite.config.js`)

In local development, `frontend/vite.config.js` binds port `5173` and proxies API, media, and WebSocket paths directly to the Express backend (`http://localhost:5000` / `ws://localhost:5000`):
- `/api` -> `http://localhost:5000`
- `/uploads` -> `http://localhost:5000`
- `/ws` -> `ws://localhost:5000` (`ws: true`)
