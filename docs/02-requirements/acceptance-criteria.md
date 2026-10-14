# Acceptance Criteria

This document articulates the concrete, verifiable Acceptance Criteria (AC) for core modules of **UniSmart AI**, following the Given-When-Then BDD (Behavior Driven Development) structure.

---

## 1. Authentication & Session Management
- **AC-AUTH-01 (Valid Credentials)**:
  - **Given** a registered user with active status,
  - **When** they submit valid email and password credentials to `/api/v1/auth/login`,
  - **Then** the server returns HTTP 200, an access token in the response payload, and a secure HTTP-only refresh token cookie.
- **AC-AUTH-02 (Invalid Credentials)**:
  - **Given** an unauthenticated client,
  - **When** they submit invalid credentials,
  - **Then** the server returns HTTP 401 with standard error envelope `INVALID_CREDENTIALS` and zero authorization tokens.
- **AC-AUTH-03 (Token Refresh)**:
  - **Given** an expired access token and a valid refresh token cookie,
  - **When** the client invokes `/api/v1/auth/refresh`,
  - **Then** the server issues a new access token and rotates the refresh token.

---

## 2. Section Attendance & Warning Triggers
- **AC-ATTN-01 (Record Attendance)**:
  - **Given** an instructor assigned to Section A of CS-101,
  - **When** the instructor marks 40 students Present and 5 students Absent and submits,
  - **Then** the system inserts one `attendance_session` and 45 `attendance_records` inside a single transaction and returns HTTP 201 Created.
- **AC-ATTN-02 (Duplicate Prevention)**:
  - **Given** an attendance session already recorded for Section A on Date 2026-10-15 Slot 1,
  - **When** an instructor attempts to post another session for the same section/date/slot,
  - **Then** the database unique constraint blocks the insert, and the API returns HTTP 409 Conflict.
- **AC-ATTN-03 (Automated Threshold Warning)**:
  - **Given** a student whose attendance drops from 76% to 74% upon a recorded Absence,
  - **When** the attendance transaction commits,
  - **Then** the system automatically generates an in-app low-attendance notification for the student and flags them on the HOD at-risk report.

---

## 3. Timetable Conflict Prevention
- **AC-TIME-01 (Room Collision Detection)**:
  - **Given** Lecture Hall 101 is already assigned to Math-101 on Wednesday 10:00 - 11:30,
  - **When** an administrator attempts to book Physics-101 in Lecture Hall 101 on Wednesday 10:30 - 12:00,
  - **Then** the conflict engine detects the 60-minute time overlap and returns HTTP 422 Unprocessable Entity specifying the conflicting section.
- **AC-TIME-02 (Instructor Overlap Detection)**:
  - **Given** Professor Tariq is assigned to teach CS-301 on Tuesday 14:00 - 15:30,
  - **When** an administrator schedules CS-101 with Professor Tariq on Tuesday 14:00 - 15:30,
  - **Then** the system detects the teacher conflict, rejects the schedule save, and returns HTTP 422.

---

## 4. AI Copilot & Question Generation
- **AC-AI-01 (Permission-Bounded Retrieval)**:
  - **Given** an authenticated student,
  - **When** the student asks the Copilot *"What are the questions for the upcoming midterm exam?"*,
  - **Then** the RAG retriever filters out unapproved/confidential assessment files, and the LLM safely states it cannot provide exam questions in advance.
- **AC-AI-02 (Draft-Only Generation)**:
  - **Given** an authenticated teacher requesting 5 questions on "Graph Traversal",
  - **When** the AI service completes generation,
  - **Then** the questions are saved with `is_approved: false` / `status: "draft"` and are **not** visible to students or added to any active quiz until the teacher explicitly clicks "Approve".

---

## 5. Security & Audit Logging
- **AC-SEC-01 (Object-Level Authorization)**:
  - **Given** Teacher A who does not instruct Section B,
  - **When** Teacher A attempts to modify grades for Section B via `/api/v1/results/section-b`,
  - **Then** the backend authorization middleware returns HTTP 403 Forbidden.
- **AC-SEC-02 (Immutable Grade Change Audit)**:
  - **Given** an authorized user updating an existing student exam mark from 65 to 78,
  - **When** the update succeeds,
  - **Then** an immutable record is automatically inserted into `audit_logs` containing the actor ID, target entity, timestamp, old value (65), new value (78), and client IP address.
