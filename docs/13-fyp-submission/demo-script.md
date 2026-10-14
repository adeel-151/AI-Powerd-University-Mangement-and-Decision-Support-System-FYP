# Final Demonstration Storyboard & Live Viva Script

This live demonstration script directly follows the **9-step storyboard defined in Chapter 17.2 of the Master FYP Specification Document** (Target Duration: 8–10 minutes).

---

## 🎬 Step-by-Step Viva Demonstration Storyboard

### Step 1: Student Login & Personal Academic Dashboard
- **Action**: Navigate to `http://localhost:5173`. Log in with student credentials (`student@unismart.edu`).
- **Observed Behavior**: The role-tailored Student Dashboard loads immediately displaying:
  - Weekly personalized timetable.
  - Overall and course-wise attendance percentages.
  - Upcoming assessments and exam schedule.
  - In-app notification center.
- **Viva Narration**: *"The student view provides immediate, transparent visibility into personal academic status. Authentication uses short-lived JWTs, and all data fetched is strictly scoped to this student's enrollments."*

### Step 2: Teacher Login, Attendance Roll Call & Announcement
- **Action**: Open second browser profile. Log in as Teacher (`teacher@unismart.edu`). Navigate to assigned course section (*CS-301 Section A*).
- **Observed Behavior**:
  - Teacher marks today's class attendance. Sets student *Ahmed Khan* as "Absent".
  - Teacher clicks **Submit Attendance**.
  - Teacher posts a course announcement: *"Midterm Exam review scheduled for Friday"*.
- **Viva Narration**: *"Teachers can only access sections explicitly assigned to them. The attendance submission is committed as a single PostgreSQL transaction."*

### Step 3: Attendance Rule Trigger & Student Notification
- **Action**: Switch back to the Student window.
- **Observed Behavior**:
  - Real-time WebSocket event delivers an urgent attendance warning notification.
  - Ahmed Khan's attendance has dipped below 75% (to 72%).
  - A visual badge indicates the risk of exam debarment.
- **Viva Narration**: *"Our backend business logic evaluates attendance thresholds immediately upon record creation. If attendance drops below the 75% institutional policy, an automated alert is dispatched via WebSockets."*

### Step 4: Teacher AI Copilot Policy & Student Insight Query
- **Action**: In Teacher portal, open the **AI Copilot** panel.
- **Query**: *"What is the department policy on granting medical leaves for midterm exams?"*
- **Observed Behavior**:
  - The Copilot retrieves approved faculty handbook guidelines via RAG and outputs a concise, grounded explanation citing Section 4.2.
- **Viva Narration**: *"The Copilot uses grounded retrieval rather than unbounded generative guessing. It states verified policy rules and cites official institutional documentation."*

### Step 5: AI Assessment Question Generation with Teacher Review
- **Action**: In Teacher portal, navigate to **Quiz / Question Bank**. Click **"Generate Draft Questions with AI"**.
- **Inputs**: Course: *Data Structures*, Topic: *Binary Search Trees*, Difficulty: *Medium*, Type: *Multiple Choice*.
- **Observed Behavior**:
  - AI microservice generates 3 candidate questions with explanations.
  - All questions are marked with status `DRAFT`.
  - Teacher edits Question 2, approves Question 1 & 2, and rejects Question 3.
- **Viva Narration**: *"In adherence to our AI Safety Rule, AI cannot publish examination questions autonomously. Faculty maintain full human-in-the-loop oversight before questions enter the active question bank."*

### Step 6: Student Complaint Submission & AI Classification / Routing
- **Action**: In Student portal, open **Complaints**.
- **Submission**: *"Projector in Lab 304 flickers intermittently during afternoon lectures, making code unreadable."*
- **Observed Behavior**:
  - AI classifier suggests Category: *"Infrastructure / Labs"* and Priority: *"Medium"*.
  - Complaint enters status `Open` and routes to Department Admin queue.
- **Viva Narration**: *"AI assists with initial triage, classification, and routing suggestions, but administrators retain full authority to override category or priority."*

### Step 7: Admin Timetable Conflict Resolution & Schedule Approval
- **Action**: Log in as Department Admin. Open **Timetable Management**.
- **Action**: Trigger timetable generation or attempt to place two classes in *Lab 304* at the same hour.
- **Observed Behavior**:
  - Constraint engine flags the hard collision.
  - Admin adjusts the room slot to *Room 102*, eliminating the conflict.
  - Admin approves and publishes the final schedule.
- **Viva Narration**: *"Our timetable engine models timeslots, rooms, and teacher availability as hard constraints, completely eliminating double-booking."*

### Step 8: Security Audit Log Verification & Role Boundaries
- **Action**: Log in as Super Admin. Open **Audit & Governance**.
- **Observed Behavior**:
  - Review immutable `audit_logs` entries created during the demo:
    - Teacher attendance modification.
    - Grade update.
    - Complaint status update.
    - Timetable publication.
  - Demonstrate that attempting to query another student's API endpoint directly yields HTTP 403 Forbidden.
- **Viva Narration**: *"All sensitive operations produce tamper-evident audit records capturing actor ID, timestamp, entity, and state changes. RBAC and object-level permissions are strictly enforced on every API route."*

### Step 9: AI Microservice Disruption (Graceful Degradation Test)
- **Action**: In terminal, stop or disconnect the Python AI service container.
- **Action**: Return to Teacher portal. Take attendance for another section or view grade roster.
- **Observed Behavior**:
  - Roll call, student listings, timetable views, and announcements function 100% normally.
  - Opening the AI Copilot displays a clean, friendly notification: *"AI Assistant is temporarily offline. Academic records remain fully accessible."*
- **Viva Narration**: *"This proves our decoupled architecture: core university operations are completely resilient and never depend on external AI API uptime."*
