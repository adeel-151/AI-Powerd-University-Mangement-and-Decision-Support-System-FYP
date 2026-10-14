# Aims & Objectives

## 1. Project Aim
The overarching aim of **UniSmart AI** is to design, develop, and evaluate an enterprise-grade, AI-augmented University Management and Decision Support System that streamlines academic administration, improves student retention through proactive early-warning analytics, reduces faculty clerical burden via assistive AI tools, and empowers institutional leadership with real-time decision metrics.

---

## 2. Specific Project Objectives

### Objective 1: Unified Multi-Tenant Academic Management Platform
- Design and implement a normalized relational data model (PostgreSQL) supporting complete university hierarchies: Faculties, Departments, Degree Programs, Academic Sessions, Courses, Sections, and Physical Rooms.
- Develop role-specific user dashboards with granular Role-Based Access Control (RBAC) for four core personas: **Student**, **Teacher**, **Department Admin (HOD)**, and **Super Admin**.

### Objective 2: End-to-End Academic Workflow Automation
- **Attendance Management**: Implement one-click section roll calls with automatic percentage computation, threshold triggers (<75%), and automated warning notifications to at-risk students.
- **Continuous Assessments & Grading**: Enable assignment creation, student submissions, rubrics, exam scheduling, grade entry, GPA/CGPA computation, and report card generation.
- **Conflict-Free Timetable Management**: Provide conflict detection algorithms that prevent room double-bookings, instructor overlapping slots, and student batch time clashes.
- **Grievance Redressal**: Implement an authenticated student complaint ticketing system with status tracking, audit logging, and automated routing to department administration.

### Objective 3: Permission-Aware AI Copilot via RAG
- Build a Python FastAPI AI microservice utilizing Retrieval-Augmented Generation (RAG) and ChromaDB vector embeddings.
- Implement strict permission filtering ensuring the AI retrieves and synthesizes answers **only** from institutional documents and records the requesting user is authorized to view.
- Provide students with instant, grounded Q&A on university bylaws, course outlines, and academic schedules without hallucinations.

### Objective 4: Human-in-the-Loop Faculty AI Tools
- Implement an AI Assessment Question Generator enabling teachers to generate multiple-choice, short-answer, and scenario questions mapped to specific topics, course learning outcomes (CLOs), and difficulty levels.
- Enforce strict "Draft-by-default" governance: generated questions are never directly added to an exam until the course instructor reviews, modifies, and marks them as approved.

### Objective 5: Intelligent Decision Support & Analytics
- Develop an early-warning student risk scoring algorithm combining attendance deficits and continuous assessment trends to flag at-risk students for departmental counseling.
- Implement automated complaint classification using NLP to categorize grievances (e.g., Harassment, Infrastructure, Grading, Timetable) and recommend priority levels to HODs.

### Objective 6: Enterprise Security, Reliability & Compliance
- Enforce secure authentication using HTTP-only cookies, JSON Web Tokens (JWT) with automatic refresh rotation, and bcrypt password hashing.
- Maintain an append-only audit log recording all critical academic events (grade modifications, attendance overrides, user deletions).
- Guarantee system resilience: ensure core university management workflows operate normally even if the external LLM provider experiences latency spikes or outages.

---

## 3. Success Metrics & Key Performance Indicators (KPIs)

| Objective Area | Target Metric | Verification Method |
|---|---|---|
| **API Response Time** | 95% of core transactional API requests served in < 200ms | Automated load testing (k6/Artillery) |
| **Timetable Validation**| 100% detection of room and instructor overlapping conflicts | Integration test suite |
| **Attendance Processing**| Instant calculation of student percentage & threshold alerts | Automated test suite |
| **AI Groundedness** | > 90% groundedness score against verified institutional policy corpus | Evaluation benchmark dataset |
| **Security Boundaries** | 0% unauthorized cross-student or cross-department data leakage | Automated security role-boundary test suite |
| **Service Decoupling** | Core ERP operational when AI service is intentionally shut down | Chaos testing / resilience test |
