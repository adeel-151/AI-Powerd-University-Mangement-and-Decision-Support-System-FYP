# Environment Variables Master Reference

This document provides an exhaustive reference of all environment variables used across **UniSmart AI**.

---

## 1. Backend Service (`backend/.env`)

| Variable Name | Required | Default / Example | Purpose / Description |
|---|:---:|---|---|
| `PORT` | Yes | `5000` | Port on which the Express HTTP & WebSocket server listens. |
| `NODE_ENV` | Yes | `development` | Runtime environment (`development`, `test`, `production`). |
| `DATABASE_URL` | Yes | `postgresql://postgres:postgres@localhost:5433/unismart_ai` | PostgreSQL connection string including user, pass, host, port, db. |
| `DB_POOL_MAX` | No | `20` | Maximum number of concurrent connections in the `pg` pool. |
| `JWT_ACCESS_SECRET`| Yes | `your-secure-access-secret-min-32-chars` | HMAC key used to sign short-lived access tokens. |
| `JWT_REFRESH_SECRET`| Yes | `your-secure-refresh-secret-min-32-chars`| HMAC key used to sign long-lived refresh tokens. |
| `ACCESS_TOKEN_TTL` | No | `15m` | Lifetime of access tokens. |
| `REFRESH_TOKEN_TTL`| No | `7d` | Lifetime of refresh token cookies. |
| `FRONTEND_ORIGIN` | Yes | `http://localhost:5173` | Allowed CORS origin for credentials and cookies. |
| `AI_SERVICE_URL` | Yes | `http://localhost:8000` | Base URL of the internal Python FastAPI AI microservice. |
| `AI_SERVICE_SECRET`| Yes | `internal-ai-microservice-shared-secret` | Shared secret header (`X-AI-Service-Secret`) for internal auth. |
| `LOG_LEVEL` | No | `debug` | Winston log severity threshold (`debug`, `info`, `warn`, `error`). |

---

## 2. AI Microservice (`ai-service/.env`)

| Variable Name | Required | Default / Example | Purpose / Description |
|---|:---:|---|---|
| `APP_ENV` | Yes | `development` | AI service runtime mode. |
| `PORT` | No | `8000` | FastAPI server listening port. |
| `AI_SERVICE_SECRET`| Yes | `internal-ai-microservice-shared-secret` | Must match `AI_SERVICE_SECRET` configured in the backend. |
| `LLM_PROVIDER` | Yes | `openai` | LLM backend (`openai`, `azure`, `ollama`). |
| `LLM_API_KEY` | Yes | `sk-proj-...` | API Key for LLM inference. |
| `LLM_MODEL` | No | `gpt-4o-mini` | Target foundation model name. |
| `CHROMA_PERSIST_DIR`| No | `./data/vector_store` | Filesystem location for ChromaDB vector embeddings. |
| `REQUEST_TIMEOUT` | No | `30` | Inbound and outbound LLM timeout in seconds. |

---

## 3. Frontend Client (`frontend/.env`)

| Variable Name | Required | Default / Example | Purpose / Description |
|---|:---:|---|---|
| `VITE_API_BASE_URL`| Yes | `http://localhost:5000/api/v1` | URL of the backend REST API gateway. |
| `VITE_WS_URL` | Yes | `ws://localhost:5000` | URL of the backend real-time WebSocket server. |
| `VITE_APP_TITLE` | No | `UniSmart AI` | Browser window title prefix. |
