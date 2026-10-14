# Local Developer Setup Guide

This guide walks a developer through setting up the complete **UniSmart AI** development environment on a local workstation (Windows, macOS, or Linux).

---

## 1. Prerequisites
Ensure the following runtimes and tools are installed:
- **Node.js**: v18.0.0 or later (v20+ LTS recommended)
- **npm**: v9.0.0 or later
- **Python**: v3.10 or v3.11 (Note: Python 3.11 recommended for broad ML wheel compatibility)
- **PostgreSQL**: v15.0 or later (or Docker Desktop)
- **Git**: v2.30+

---

## 2. Installation Steps

### Step 1: Clone Repository
```bash
git clone https://github.com/your-username/unismart-ai.git
cd unismart-ai
```

### Step 2: Install Node.js Dependencies (Frontend & Backend)
The root repository utilizes npm workspaces:
```bash
# Installs packages for both frontend and backend in one step
npm install
```

### Step 3: Set Up Database (PostgreSQL)
1. Ensure PostgreSQL is running (default port `5432` or local development port `5433`).
2. Create the project database:
```bash
createdb -U postgres -h localhost -p 5433 unismart_ai
```
3. Run the schema migrations and demo seeds:
```bash
psql -U postgres -h localhost -p 5433 -d unismart_ai -f database/schema/00_extensions.sql
# Apply remaining schema scripts in sequence (see docs/04-database/migration-guide.md)
```

### Step 4: Set Up Python AI Microservice
```bash
cd ai-service
# Create and activate virtual environment
python -m venv .venv

# On Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# On Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
cd ..
```

### Step 5: Configure Environment Variables
Copy all `.env.example` templates to `.env`:
```bash
# Backend
cp backend/.env.example backend/.env

# AI Service
cp ai-service/.env.example ai-service/.env

# Frontend
cp frontend/.env.example frontend/.env
```
Update `DATABASE_URL` in `backend/.env` with your local PostgreSQL credentials:
`DATABASE_URL=postgresql://postgres:postgres@localhost:5433/unismart_ai`

---

## 3. Running the Development Servers

You can launch all services concurrently from the root directory:

```bash
# Run Frontend (Vite) and Backend (Express) concurrently
npm run dev

# In a second terminal, launch the Python FastAPI AI service:
npm run dev:ai
```

- **Frontend Client**: Accessible at `http://localhost:5173`
- **Backend API**: Accessible at `http://localhost:5000/api/v1`
- **AI Microservice**: Accessible at `http://localhost:8000/docs` (Swagger UI)
