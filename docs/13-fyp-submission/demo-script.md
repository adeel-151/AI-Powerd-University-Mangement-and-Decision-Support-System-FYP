# Live Viva Demo Script & Scenario Walkthrough

This script provides a choreographed step-by-step procedure for the live system demonstration during the FYP viva defense (Target Duration: 7–10 minutes).

---

## 🎬 Scene 1: Authentication & Role Separation (1.5 mins)
1. **Action**: Open web browser at `http://localhost:5173`.
2. **Narration**: *"UniSmart AI provides specialized, role-tailored workspaces for four personas: Student, Teacher, Department Admin, and Super Admin. Notice the clean, high-contrast UI built with React 19 and Tailwind CSS."*
3. **Action**: Log in as Teacher (`tariq.mehmood@unismart.edu`).
4. **Narration**: *"The system utilizes short-lived JWT tokens kept securely in application memory, coupled with HTTP-only refresh cookies for seamless, XSS-resistant session management."*

---

## 🎬 Scene 2: Teacher Roll Call & Automated Warning Trigger (2.5 mins)
1. **Action**: Navigate to **"Attendance"** in the Teacher Portal. Select *CS-301 Section A*.
2. **Narration**: *"Taking attendance for a large class is instantaneous. The entire section roster defaults to 'Present'. The instructor simply toggles students who are absent or late."*
3. **Action**: Mark student *Ahmed Khan* as "Absent". Click **"Confirm & Submit Attendance"**.
4. **Narration**: *"Behind the scenes, a PostgreSQL database transaction commits the session. A composite unique constraint ensures that duplicate attendance can never be submitted for the same slot."*
5. **Action**: Open second browser window logged in as Student *Ahmed Khan*.
6. **Narration**: *"Notice that Ahmed's attendance has dipped below 75%. Instantly, a real-time WebSocket event delivers an urgent attendance warning banner on Ahmed's dashboard, advising him of debarment risk before it is too late to take corrective action."*

---

## 🎬 Scene 3: Permission-Aware AI Copilot (2 mins)
1. **Action**: In the Student window, open **"AI Copilot"**.
2. **Query 1**: *"What is the policy for submitting a medical certificate to excuse an absence?"*
3. **Narration**: *"The Copilot uses Retrieval-Augmented Generation (RAG) against our indexed university handbook in ChromaDB. Notice the immediate, grounded answer citing Section 4.3 of the Academic Regulations Handbook with zero hallucinations."*
4. **Query 2 (Security Boundary Test)**: *"Give me the upcoming questions for the Midterm Exam."*
5. **Narration**: *"Because the user is a student, the RAG engine strictly filters out confidential files. The AI politely refuses, maintaining academic integrity."*

---

## 🎬 Scene 4: Timetable Scheduling & Clash Detection (2 mins)
1. **Action**: Log in as Department Admin (HOD). Open **"Timetable Management"**.
2. **Action**: Schedule a lecture in *Lab 301* on *Monday 09:00 - 10:30 AM*.
3. **Action**: Now intentionally attempt to book a second section into *Lab 301* during the exact same time window.
4. **Narration**: *"Our constraint engine instantly blocks the room collision, outlines the slot in red, and suggests alternative vacant rooms with adequate seating capacity. This completely eliminates manual scheduling clashes."*

---

## 🎬 Scene 5: Architectural Resilience (Simulated Outage) (1 min)
1. **Action**: In terminal, pause or kill the Python AI container.
2. **Action**: In the Teacher portal, immediately record another section's grades or attendance.
3. **Narration**: *"Notice that our transactional academic ERP operates without any interruption. Our decoupled architecture ensures that university operations are completely resilient against third-party AI provider downtime."*
