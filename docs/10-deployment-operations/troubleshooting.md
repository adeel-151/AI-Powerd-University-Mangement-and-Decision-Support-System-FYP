# Operational Troubleshooting Guide

This document lists common operational issues, diagnostics, and step-by-step remediation procedures for **UniSmart AI**.

---

## Issue 1: Database Connection Refused (`ECONNREFUSED 127.0.0.1:5432`)
- **Symptoms**: Backend fails to start on boot; logs display `database connection failed`.
- **Diagnosis**: PostgreSQL server service is either stopped or listening on an unexpected port.
- **Resolution**:
  1. On Windows, check service: `Get-Service *postgres*`.
  2. Verify active port: `Test-NetConnection -ComputerName 127.0.0.1 -Port 5433` (or 5432).
  3. Ensure `DATABASE_URL` in `backend/.env` matches the running port.

---

## Issue 2: AI Microservice Offline / Slow Responses (`AI_SERVICE_UNAVAILABLE`)
- **Symptoms**: Copilot displays a warning: *"AI service is temporarily offline"*. Core ERP features remain working.
- **Diagnosis**: Python FastAPI server is stopped, or OpenAI API key has exceeded quota.
- **Resolution**:
  1. Check AI service terminal logs for exceptions (`loguru`).
  2. Test local endpoint directly: `curl http://localhost:8000/api/v1/health`.
  3. Confirm `LLM_API_KEY` in `ai-service/.env` is active.

---

## Issue 3: Timetable Slot Save Fails with HTTP 422
- **Symptoms**: Administrator cannot save a lecture slot in the Timetable Builder.
- **Diagnosis**: Clash detection engine detected an overlapping room or instructor assignment.
- **Resolution**:
  1. Inspect the error envelope returned: `conflictingSectionId` and `slot` are identified.
  2. Reassign the conflicting section or pick another vacant room with sufficient capacity.
