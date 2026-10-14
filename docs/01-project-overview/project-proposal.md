# UniSmart AI — Final Year Project Proposal

## Project Title
**UniSmart AI: AI-Powered University Management & Decision Support System**

## Academic Information
- **Project Type**: Final Year Project (FYP) / Capstone
- **Target Domain**: Higher Education Administration & Artificial Intelligence
- **Target Institutions**: Universities, Colleges, Academic Departments

---

## 1. Executive Summary
Modern universities struggle with fragmented software systems: student portals, teacher gradebooks, timetable planners, complaint desks, and administrative reporting are typically spread across disconnected legacy tools or spreadsheets. Furthermore, decision-makers (Vice Chancellors, Deans, Heads of Departments) lack proactive, real-time intelligence to detect at-risk students, teacher workload bottlenecks, and classroom scheduling conflicts before they escalate.

**UniSmart AI** is an intelligent, integrated university management and decision-support platform. It unifies core academic workflows (admissions, enrollments, attendance, assessments, exams, timetable, complaints) under a robust role-based architecture while embedding targeted, permission-governed AI capabilities. Through Retrieval-Augmented Generation (RAG) and automated analytics, UniSmart AI acts as an academic copilot for students, an intelligent assistant for teachers, and a decision-support command center for university leadership.

---

## 2. Motivation & Background
Universities handle thousands of concurrent interactions daily:
1. **Students** need transparent access to attendance percentages, grading criteria, timetable changes, and instant answers to university regulations without waiting in queue at administration offices.
2. **Teachers** spend hundreds of hours drafting assessment questions, marking attendance manually, calculating grade statistics, and answering repetitive syllabus inquiries.
3. **Department Heads (HODs)** struggle to spot students with falling attendance or failing grades until final exams when it is too late to intervene. Timetable scheduling is prone to double-booking rooms and faculty.
4. **University Administrators** lack unified audit logs, security governance, and verifiable compliance data.

Existing Commercial Off-The-Shelf (COTS) solutions are either prohibitively expensive, closed-source, or lack modern generative AI capabilities tailored to higher education ethics and privacy regulations.

---

## 3. Proposed Solution
UniSmart AI is designed as a three-tier modular system:
1. **Modern Responsive Client (Frontend)**: React 19 + Tailwind CSS + shadcn/ui providing specialized user interfaces for four distinct roles: Student, Teacher, Department Admin, and Super Admin.
2. **Mission-Critical Core (Backend)**: Node.js + Express + PostgreSQL managing transactional integrity, relational security, role-based access control (RBAC), audit logging, and WebSocket notifications.
3. **Specialized AI Service**: Python + FastAPI orchestrating LLMs and vector embeddings with ChromaDB to deliver grounded answers, question generation, complaint classification, and predictive retention insights.

---

## 4. Key Innovations & Differentiators
1. **Permission-Aware RAG Copilot**: Unlike generic chatbots, the UniSmart Copilot strictly retrieves only the documents and records the current logged-in user has authorization to view (e.g. students cannot query other students' transcripts or confidential exam answer keys).
2. **Human-in-the-Loop AI Question Generation**: AI generates assessment questions mapped to Bloom's Taxonomy and syllabus topics, but questions remain in draft state until reviewed, edited, and approved by the course instructor.
3. **Automated Risk Early Warning System**: Algorithmic attendance tracking alerts students and HODs when attendance drops below the statutory 75% threshold before examination debarment.
4. **Intelligent Timetable Conflict Engine**: Detects room double-bookings, instructor overlapping hours, and student batch conflicts automatically during scheduling.
5. **Architectural Resilience**: The core university ERP remains fully functional even when external AI API providers experience outages or latency spikes.

---

## 5. Technology Stack Summary
- **Frontend**: React 19, Vite, Tailwind CSS v4, shadcn/ui (Radix primitives), TanStack Query, React Router v7, Zustand, Axios, Lucide Icons.
- **Backend API**: Node.js 18+, Express.js 5, pg (node-postgres connection pool), jsonwebtoken, bcrypt, Winston logger.
- **Database**: PostgreSQL 15+ (relational, 3NF schema, ACID compliance, transactions, foreign keys, triggers).
- **AI Microservice**: Python 3.11, FastAPI, Uvicorn, LangChain, OpenAI/Custom LLM, ChromaDB, Sentence-Transformers, Pydantic v2.
- **Real-Time Communication**: WebSocket / ws module with heartbeat and JWT handshake.
- **Containerization & Dev**: Docker, Docker Compose, PowerShell automation scripts.
