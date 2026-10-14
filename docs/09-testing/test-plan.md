# Master Test Plan

This document governs the test execution phases, environment configurations, and entry/exit criteria for **UniSmart AI**.

---

## 1. Test Environment Configuration
- **Test Database**: PostgreSQL instance initialized with dedicated database `unismart_ai_test`.
- **Test Data**: Deterministic synthetic fixtures generated via `tests/fixtures/synthetic-student-records.json`.
- **Mock AI Endpoint**: Local mock HTTP server simulating FastAPI responses for offline backend unit testing.

---

## 2. Testing Phases

### Phase 1: Authentication & Authorization Tests
- Verification of token generation, expiry, silent refresh, and RBAC rejection of unauthorized endpoints.

### Phase 2: Transactional Academic Workflow Tests
- Multi-row enrollment consistency.
- Attendance roll call and threshold calculation.
- Timetable collision engine verification.

### Phase 3: AI Service Evaluation
- Benchmark test of 100 questions against the RAG policy corpus.
- Verification that student queries cannot retrieve administrative documents.

### Phase 4: User Acceptance Testing (UAT)
- Faculty, student, and administrator trial testing against sample academic scenarios.

---

## 3. Exit Criteria for FYP Defense
1. 0 critical or high-severity security defects.
2. 100% of functional requirements (FR-1 through FR-40) passing automated integration tests.
3. Successful demonstration of graceful degradation during simulated AI microservice shutdown.
