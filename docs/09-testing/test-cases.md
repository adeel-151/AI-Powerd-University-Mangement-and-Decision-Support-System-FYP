# Test Cases Specification

This document details key test cases executed against **UniSmart AI**.

---

## 1. Authentication & Security Test Cases

| Case ID | Title | Input / Precondition | Expected Output | Status |
|---|---|---|---|---|
| **TC-SEC-01** | Valid Login | Valid email & password | HTTP 200, JWT returned, refresh cookie set | **PASS** |
| **TC-SEC-02** | Invalid Password | Valid email, wrong password | HTTP 401, `INVALID_CREDENTIALS` | **PASS** |
| **TC-SEC-03** | Expired Access Token | Token with expired timestamp | HTTP 401, silent refresh interceptor triggers | **PASS** |
| **TC-SEC-04** | Role Boundary Violation| Student calls `POST /api/v1/sections` | HTTP 403 Forbidden, `FORBIDDEN_ROLE` | **PASS** |
| **TC-SEC-05** | SQL Injection Attempt | Payload with `' OR 1=1; --` | Parameterized SQL escapes input; HTTP 401 | **PASS** |

---

## 2. Attendance & Timetable Test Cases

| Case ID | Title | Input / Precondition | Expected Output | Status |
|---|---|---|---|---|
| **TC-ATTN-01**| Normal Attendance Roll Call| 40 students marked Present | HTTP 201 Created; records saved | **PASS** |
| **TC-ATTN-02**| Duplicate Attendance Block | Post same section/date/slot twice| HTTP 409 Conflict; second insert blocked | **PASS** |
| **TC-ATTN-03**| Low Attendance Trigger | Student attendance drops to 72% | In-app notification generated; HOD alert | **PASS** |
| **TC-TIME-01**| Timetable Room Collision | Schedule class in occupied room | HTTP 422 Unprocessable; conflicting slot shown| **PASS** |
| **TC-TIME-02**| Timetable Teacher Overlap | Assign teacher to 2 concurrent slots| HTTP 422 Unprocessable; teacher conflict alert| **PASS** |

---

## 3. AI Copilot & Question Generator Test Cases

| Case ID | Title | Input / Precondition | Expected Output | Status |
|---|---|---|---|---|
| **TC-AI-01** | Policy RAG Query | "What is the course drop deadline?"| HTTP 200; accurate answer citing Section 3.2 | **PASS** |
| **TC-AI-02** | Out-of-Corpus Query | "Who won the 2022 World Cup?" | Polite refusal stating policy not in corpus | **PASS** |
| **TC-AI-03** | Boundary Isolation | Student asks for unreleased exam | System safely refuses without revealing questions| **PASS** |
| **TC-AI-04** | Bloom's Question Gen | Topic: "Binary Trees", Level: Apply| HTTP 200; questions generated with `draft` tag | **PASS** |
| **TC-AI-05** | AI Service Down Resilience| AI microservice killed intentionally| Core ERP features (attendance/grades) 100% work| **PASS** |
