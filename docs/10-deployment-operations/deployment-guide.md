# Deployment and Operations Guide

This document details the deployment topology, environment configurations, backup/recovery strategies, and observability framework for **UniSmart AI**, strictly reflecting **Chapter 14 of the Master FYP Specification Document**.

---

## 1. Recommended Deployment Topology (Master Chapter 14.1)
- **Frontend**: Vercel, Netlify, or equivalent static/edge hosting.
- **Node.js + Express.js API**: Render, Railway, Fly.io, or a comparable container/PaaS platform.
- **PostgreSQL**: Managed PostgreSQL such as Supabase, Neon, AWS RDS, or a managed cloud database.
- **AI Service**: Separate container/service (FastAPI + Uvicorn) with restricted internal network access.
- **Object Storage**: S3-compatible storage (AWS S3, Cloudflare R2, MinIO) for approved evidence and submission files.
- **Monitoring**: Structured logs + application error monitoring + uptime checks.

---

## 2. Environments (Master Chapter 14.2)

| Environment | Purpose | Data |
|---|---|---|
| **Development** | Local coding and rapid testing | Synthetic / local data |
| **Staging** | Deployment rehearsal and integration testing | Synthetic or masked data |
| **Production / Demo** | Final presentation and realistic demonstration | Approved synthetic/demo dataset |

---

## 3. Configuration and Secrets (Master Chapter 14.3)
- Keep secrets strictly out of source control.
- Use environment variables or a managed secret store (e.g. Doppler, AWS Secrets Manager).
- Separate database credentials and API keys by environment.
- Rotate compromised credentials immediately.
- **Never place model provider API keys in React client code**.

---

## 4. Backup and Recovery (Master Chapter 14.4)
- **Automated Database Backups**: Enable point-in-time automated backups where provided by the managed database.
- **Restoration Validation**: Document restore steps and test them before final submission.
- **Reproducible Configuration**: Keep application configuration reproducible through version control and environment templates (`.env.example`).
- **Demo Data Export**: Export critical FYP demo seed data in a controlled, non-sensitive format (`database/seeds/`).

---

## 5. Observability (Master Chapter 14.5)
- **Request ID Tracking**: Unique UUID request ID attached to every incoming API request and returned in JSON response envelopes.
- **Structured JSON Logs**: Winston-formatted JSON logs for server events.
- **Exception Error Tracking**: Global unhandled exception catching and logging.
- **Latency & Error Metrics**: Basic API latency and status code error rates.
- **AI Metrics**: AI service inference latency, failure rate, and token/cost metrics where applicable.
- **Health Endpoint**: Dedicated `/api/v1/health` and `/health` endpoints for automated deployment and container uptime checks.
