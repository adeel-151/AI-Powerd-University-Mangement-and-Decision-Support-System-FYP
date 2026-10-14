# Use Case Specifications

This document defines the primary Use Cases (UC) for **UniSmart AI**, detailing actors, preconditions, triggers, main success scenarios, and alternative flows.

---

## UC-01: Take Section Attendance
- **Primary Actor**: Course Teacher
- **Preconditions**:
  1. Teacher is logged into UniSmart AI.
  2. Teacher is assigned to the specified course section for the active semester.
- **Trigger**: Teacher navigates to section attendance page during or after a scheduled lecture.
- **Main Success Scenario**:
  1. Teacher selects Course Section and Date.
  2. System retrieves enrolled students and displays a roster defaulting to "Present".
  3. Teacher toggles students who are "Absent", "Late", or "Excused".
  4. Teacher clicks **"Submit Attendance"**.
  5. System validates that no attendance session already exists for this section on this date/slot.
  6. System begins a database transaction and inserts the `attendance_session` and individual `attendance_records`.
  7. System computes updated cumulative attendance percentages for all affected students.
  8. If any student falls below 75%, system triggers an automated low-attendance warning notification.
  9. System confirms success with an alert and commits the transaction.
- **Alternative Flows**:
  - *4a. Duplicate Session Detected*: System alerts teacher that attendance has already been recorded for this slot and offers an "Edit Existing Attendance" mode.
  - *8a. Unauthorized Section*: If an instructor attempts to submit attendance for a section they do not teach, system logs a security warning and returns HTTP 403 Forbidden.

---

## UC-02: Query University Copilot (RAG)
- **Primary Actor**: Student / Teacher / Administrator
- **Preconditions**: User is authenticated with a valid JWT token.
- **Trigger**: User opens the AI Copilot chat interface and submits a question (e.g., *"What is the deadline for course withdrawal without academic penalty?"*).
- **Main Success Scenario**:
  1. Frontend submits user query along with user context to `POST /api/v1/ai/copilot`.
  2. Backend authenticates user, extracts role and department scope, and forwards request to the AI Service.
  3. AI Service embeds query using `sentence-transformers` and performs vector similarity search in ChromaDB.
  4. Vector search strictly filters chunks by the user's permissible security classification level.
  5. AI Service constructs a grounded prompt incorporating the retrieved policy context chunks.
  6. LLM generates a concise, accurate response citing the official document title and section.
  7. Response is returned to the user with attribution badges.
- **Alternative Flows**:
  - *3a. No Relevant Documents Found*: AI Copilot gracefully replies that official policy on this topic is not in the knowledge base and advises contacting the department office.
  - *4a. Unauthorized Record Query*: If a student asks for another student's GPA, the retrieval filter excludes confidential records and the system replies that it cannot access third-party private records.
  - *5a. AI Service Timeout*: If the AI microservice does not reply within 5 seconds, backend returns a friendly message explaining that the AI Copilot is temporarily offline while all ERP features remain active.

---

## UC-03: Generate Assessment Questions (AI-Assisted)
- **Primary Actor**: Course Teacher
- **Preconditions**: Teacher has an active course assignment.
- **Trigger**: Teacher opens the Question Generator tab inside Assessment Management.
- **Main Success Scenario**:
  1. Teacher selects Subject/Course, Topic (e.g., *"Binary Search Trees"*), Bloom's Level (*"Application"*), Question Type (*"Multiple Choice"*), and Question Count (*5*).
  2. Teacher clicks **"Generate Questions"**.
  3. Backend forwards structured parameters to the AI Service.
  4. AI Service invokes the question generation prompt template and returns structured JSON questions with answer keys and rationale.
  5. System renders the generated questions in an interactive review editor.
  6. Questions are tagged with `status: "draft"`.
  7. Teacher reviews each question, edits distractors if needed, selects 4 questions, and clicks **"Approve & Save to Question Bank"**.
  8. System persists approved questions to the course question bank.
- **Alternative Flows**:
  - *7a. Rejection*: Teacher rejects all questions and alters the prompt constraints for a fresh generation batch.

---

## UC-04: Schedule Timetable Slot with Clash Detection
- **Primary Actor**: Department Admin (HOD / Timetable Coordinator)
- **Preconditions**: Active semester session, courses, sections, rooms, and faculty allocations are defined.
- **Trigger**: Admin selects a course section and attempts to assign Day, Start Time, End Time, and Room.
- **Main Success Scenario**:
  1. Admin chooses Section (e.g., *CS-101 Section A*), Day (*Monday*), Slot (*09:00 - 10:30*), and Room (*Lab 301*).
  2. Admin clicks **"Save Slot"**.
  3. System initiates conflict check:
     - Check 1: Is *Lab 301* already booked on Monday 09:00 - 10:30? (Result: No)
     - Check 2: Is the assigned teacher already teaching another section on Monday 09:00 - 10:30? (Result: No)
     - Check 3: Does this student batch already have a concurrent lecture? (Result: No)
  4. System saves the timetable slot and broadcasts an update event via WebSocket.
  5. System displays success confirmation.
- **Alternative Flows**:
  - *3a. Room Collision*: Room is already occupied by *EE-201*. System rejects submission, highlights conflicting slot in red, and suggests alternative vacant rooms with adequate capacity.
  - *3b. Teacher Overlap*: Teacher is already assigned to *CS-305*. System alerts admin and blocks slot assignment until resolved.

---

## UC-05: Submit & Triage Student Complaint
- **Primary Actor**: Student (Submitter), Department Admin (Resolver)
- **Preconditions**: Student is authenticated and enrolled in a department program.
- **Trigger**: Student experiences an issue (e.g., missing lab equipment or grading discrepancy) and clicks "File Complaint".
- **Main Success Scenario**:
  1. Student fills out Title, Category, Severity, and Detailed Description, then submits.
  2. Backend receives payload and forwards text to AI service for automated classification.
  3. AI service categorizes complaint (e.g., *"Infrastructure"*) and assesses urgency (*"High"* based on equipment failure).
  4. System saves complaint record with status `Submitted` and logs initial entry into `complaint_status_history`.
  5. System sends instant confirmation notification to student and alert notification to HOD dashboard.
  6. HOD reviews complaint, changes status to `Under Review`, assigns it to Lab Engineer, and adds internal remarks.
  7. Upon resolution, HOD updates status to `Resolved` with resolution details.
  8. Student receives real-time notification of resolution.
