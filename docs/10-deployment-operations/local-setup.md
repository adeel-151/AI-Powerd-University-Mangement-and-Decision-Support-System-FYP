# Local Development Setup

Follow this guide to run **UniSmart AI** locally across PostgreSQL, Express Backend (`:5000`), FastAPI AI Service (`:8000`), and React Vite Frontend (`:5173`).

---

## 1. Prerequisites

- **Node.js**: v20+ with npm workspaces enabled
- **PostgreSQL**: v16+ / v18 with `unismart_ai` database created
- **Python**: v3.11+ with FastAPI dependencies installed (`ai-service/requirements.txt`)

---

## 2. Database Schema & Seed Setup

From the workspace root, run the sequential PostgreSQL migration (`00`–`22`) and demo seed scripts:

```powershell
# Apply sequential DDL migrations to DATABASE_URL
npm run db:migrate --workspace=backend

# Populate institutional demo hierarchy, users, courses, fees, and telemetry
npm run db:seed --workspace=backend
```

*(Alternatively, individual scripts `database/00_extensions.sql` through `database/22_background_jobs.sql` can be applied sequentially via `psql`; see [migration-guide.md](file:///d:/AI-Powerd-University-Management-and-Decision-Support-System-FYP/docs/04-database/migration-guide.md).)*

---

## 3. Environment Configuration

Ensure required variables are set in `backend/.env` and `ai-service/.env` per [environment-variables.md](file:///d:/AI-Powerd-University-Management-and-Decision-Support-System-FYP/docs/10-deployment-operations/environment-variables.md):
- `DATABASE_URL`
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`
- `AI_SERVICE_URL` & `AI_SERVICE_SECRET` (shared secret between Express and FastAPI)

---

## 4. Starting Services

### Combined Workspace Startup (Recommended)

```powershell
# Starts Express backend (:5000), FastAPI AI service (:8000), and Vite frontend (:5173)
npm run dev:all
```

### Individual Service Startup

```powershell
# Express backend + WebSocket server (:5000)
npm run dev --workspace=backend

# FastAPI AI service (:8000)
npm run dev:ai

# Vite React frontend (:5173)
npm run dev --workspace=frontend
```

---

## 5. Verification Commands

```powershell
# Lint frontend codebase (oxlint)
npm run lint

# Verify React portal route contracts
node frontend/src/tests/routes/app-contracts.test.mjs

# Build frontend production bundle
npm run build:frontend

# Run backend Jest unit, API, integration, and security suites
npm run test:backend

# Run Python AI service & RAG evaluation suite
npm run test:ai
```
