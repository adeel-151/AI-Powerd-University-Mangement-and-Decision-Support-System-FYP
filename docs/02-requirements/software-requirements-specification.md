# Software Requirements Specification (SRS)
## UniSmart AI: AI-Powered University Management & Decision Support System

**Standard**: IEEE 830-1998 Format  
**Version**: 1.0.0  
**Status**: Approved & Baseline  

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) document provides a complete description of all functional, non-functional, security, and interface requirements for **UniSmart AI**. It is intended for software engineers, QA testers, database administrators, academic supervisors, and project evaluators.

### 1.2 Scope of the Software
UniSmart AI is an integrated, web-based university management and decision support system. It provides end-to-end administration of academic structures, enrollments, attendance, assessments, timetable scheduling, grievances, and notifications, supplemented by a permission-governed Retrieval-Augmented Generation (RAG) AI assistant and automated retention analytics.

### 1.3 Definitions, Acronyms, and Abbreviations
- **CLO**: Course Learning Outcome
- **DTO**: Data Transfer Object
- **ERP**: Enterprise Resource Planning
- **HOD**: Head of Department
- **JWT**: JSON Web Token
- **PII**: Personally Identifiable Information
- **RAG**: Retrieval-Augmented Generation
- **RBAC**: Role-Based Access Control
- **SRS**: Software Requirements Specification
- **3NF**: Third Normal Form (Relational Database Design)

---

## 2. Overall Description

### 2.1 Product Perspective
UniSmart AI operates as an autonomous, self-contained multi-tier enterprise web application:
- **Presentation Tier**: Single Page Application built on React 19 and Tailwind CSS.
- **Application Tier**: RESTful API service built on Node.js and Express.js, providing business logic, security middleware, and real-time WebSocket broadcasting.
- **Data Tier**: ACID-compliant relational storage in PostgreSQL 15+.
- **Intelligence Tier**: Dedicated microservice built on Python FastAPI, ChromaDB, and LangChain for RAG and NLP operations.

### 2.2 User Classes & Characteristics
1. **Student**: Technical proficiency: moderate. Needs responsive, intuitive access to timetable, attendance, marks, and instant AI guidance on institutional queries.
2. **Teacher**: Technical proficiency: moderate to high. Demands rapid bulk attendance workflows, flexible assessment authoring, and AI-assisted question drafting.
3. **Department Admin (HOD / Program Coordinator)**: Technical proficiency: high. Requires high-level analytics, timetable conflict validation, student risk detection, and complaint triage.
4. **Super Admin (System Administrator)**: Technical proficiency: expert. Manages user provisioning, system settings, security governance, and audit verification.

### 2.3 Operating Environment
- **Server OS**: Linux (Ubuntu 22.04 LTS recommended) / Windows Server / macOS.
- **Client OS**: OS-independent (runs in any modern evergreen web browser).
- **Database Engine**: PostgreSQL 15.0 or later.
- **Runtimes**: Node.js 18.0.0+, Python 3.10.0+.

---

## 3. Specific Requirements

### 3.1 External Interface Requirements
- **User Interfaces**: Clean, high-contrast, modern UI adhering to WCAG 2.1 AA accessibility standards, built with shadcn/ui and Tailwind CSS.
- **Hardware Interfaces**: Standard TCP/IP networking hardware.
- **Software Interfaces**: PostgreSQL connection pool via `pg` driver; Python AI service via internal REST HTTP/JSON; real-time notifications via standard WebSocket.

### 3.2 System Features & Functional Requirements Summary
- **Module 1 (Identity & Access)**: User authentication, JWT issuance, password reset, session refresh, and RBAC authorization.
- **Module 2 (University Hierarchy)**: Full CRUD for faculties, departments, degree programs, semesters, courses, sections, and physical rooms.
- **Module 3 (Enrollments)**: Course offering, section assignment, student course registration, and enrollment validation.
- **Module 4 (Attendance Management)**: Session creation, student status recording (Present/Absent/Late/Excused), percentage calculation, and automated warning notifications (< 75%).
- **Module 5 (Assessments & Grading)**: Assignment creation, submission uploads, grading, question bank management, exam scheduling, and GPA calculation.
- **Module 6 (Timetable Management)**: Slot scheduling, room allocation, and automated constraint checking (zero room or teacher collisions).
- **Module 7 (Complaints & Redressal)**: Student complaint ticketing, AI priority classification, administrative resolution, and status history.
- **Module 8 (AI Copilot & Assistive Intelligence)**: Permission-governed policy Q&A, draft question generation, and retention risk indicators.
- **Module 9 (Audit & Governance)**: Immutable logging of all sensitive administrative actions.

---

## 4. Verification & Validation Matrix
All requirements detailed in this specification are verified through automated unit tests, integration tests, security authorization boundary tests, and manual User Acceptance Testing (UAT).
