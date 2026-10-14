# Functional Requirements

This document enumerates the formal Functional Requirements (FR) for the **UniSmart AI** platform, indexed by operational domain and prioritized using the MoSCoW methodology (Must have, Should have, Could have, Won't have).

---

## 1. Authentication & User Management (AUTH)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-AUTH-01** | The system shall authenticate users using email/username and password, returning short-lived JWT access tokens (15m) and secure refresh tokens (7d). | All | **Must** |
| **FR-AUTH-02** | The system shall enforce Role-Based Access Control (RBAC) across Student, Teacher, Department Admin, and Super Admin roles. | All | **Must** |
| **FR-AUTH-03** | The system shall provide secure password hashing using bcrypt with a minimum work factor of 10. | All | **Must** |
| **FR-AUTH-04** | The system shall support administrative account provisioning and role assignment. | Super Admin | **Must** |
| **FR-AUTH-05** | The system shall enforce session invalidation upon explicit user logout. | All | **Must** |

---

## 2. University Academic Structure (STRUCT)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-STRUCT-01** | The system shall allow Super Admins to create and manage Faculties and Academic Departments. | Super Admin | **Must** |
| **FR-STRUCT-02** | The system shall manage Degree Programs (e.g. BSCS, BBA) with designated credit requirements and duration. | Dept Admin | **Must** |
| **FR-STRUCT-03** | The system shall manage Academic Sessions (e.g. Fall 2026, Spring 2027) with active semester flags. | Dept Admin | **Must** |
| **FR-STRUCT-04** | The system shall manage Courses with course codes, credit hours, prerequisites, and descriptions. | Dept Admin | **Must** |
| **FR-STRUCT-05** | The system shall support section creation for courses and assignment of primary instructors. | Dept Admin | **Must** |
| **FR-STRUCT-06** | The system shall maintain an inventory of physical rooms with designated capacities and room types (Lecture Hall, Lab). | Super Admin | **Must** |

---

## 3. Student Enrollment (ENROLL)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-ENROLL-01** | The system shall allow authorized administrators to enroll eligible students into specific course sections. | Dept Admin | **Must** |
| **FR-ENROLL-02** | The system shall prevent duplicate enrollment of a student in multiple sections of the same course in a single session. | System | **Must** |
| **FR-ENROLL-03** | The system shall display enrolled courses, section teachers, and credit hours on the student dashboard. | Student | **Must** |

---

## 4. Attendance Management (ATTN)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-ATTN-01** | The system shall permit instructors to create attendance sessions for their assigned sections. | Teacher | **Must** |
| **FR-ATTN-02** | The system shall allow instructors to mark student attendance status (Present, Absent, Late, Excused) in bulk. | Teacher | **Must** |
| **FR-ATTN-03** | The system shall reject duplicate attendance records for the same student within the same attendance session. | System | **Must** |
| **FR-ATTN-04** | The system shall compute real-time attendance percentages for each enrolled student per course. | System | **Must** |
| **FR-ATTN-05** | The system shall automatically generate warning alerts to students and HODs when attendance falls below 75%. | System | **Must** |

---

## 5. Assessments, Examinations & Grading (ASSESS)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-ASSESS-01** | The system shall permit instructors to create assignments with title, instructions, due date, and maximum marks. | Teacher | **Must** |
| **FR-ASSESS-02** | The system shall allow students to upload assignment submissions with digital timestamps. | Student | **Must** |
| **FR-ASSESS-03** | The system shall permit instructors to grade student submissions, enter numerical scores, and provide written feedback. | Teacher | **Must** |
| **FR-ASSESS-04** | The system shall support a question bank with difficulty tags (Easy, Medium, Hard) and topic categorization. | Teacher | **Should** |
| **FR-ASSESS-05** | The system shall record midterm and final exam scores and compute weighted course grades and GPA/CGPA. | Teacher / Admin| **Must** |

---

## 6. Timetable & Scheduling (TIME)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-TIME-01** | The system shall allow department administrators to schedule weekly timetable slots (day, time, room, section). | Dept Admin | **Must** |
| **FR-TIME-02** | The system shall automatically detect and reject room allocation collisions (two sections scheduled in the same room simultaneously). | System | **Must** |
| **FR-TIME-03** | The system shall automatically detect and reject instructor scheduling collisions (same teacher assigned to two concurrent lectures). | System | **Must** |
| **FR-TIME-04** | The system shall display personalized weekly timetables to students and teachers based on their active enrollments. | Student/Teacher| **Must** |

---

## 7. Complaints & Student Grievances (COMP)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-COMP-01** | The system shall allow students to submit grievances with category, title, description, and optional attachment. | Student | **Must** |
| **FR-COMP-02** | The system shall record an audit history of all complaint status transitions (Submitted -> Under Review -> Resolved -> Closed). | System | **Must** |
| **FR-COMP-03** | The system shall allow department administrators to review, assign, update, and resolve complaints. | Dept Admin | **Must** |

---

## 8. AI Copilot & Decision Support (AI)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-AI-01** | The system shall provide a conversational Copilot answering student questions based on verified university policy documents (RAG). | Student | **Must** |
| **FR-AI-02** | The AI Copilot shall enforce permission boundaries: never revealing unauthorized student grades or private records. | System | **Must** |
| **FR-AI-03** | The system shall generate draft assessment questions mapped to Bloom's Taxonomy upon teacher request. | Teacher | **Must** |
| **FR-AI-04** | AI-generated questions shall remain in draft state until reviewed and approved by the course instructor. | Teacher | **Must** |
| **FR-AI-05** | The system shall automatically classify student complaint text into categories and suggest initial urgency scores. | Dept Admin | **Should** |
| **FR-AI-06** | The system shall calculate composite student academic risk scores combining attendance and assessment deficits. | Dept Admin | **Should** |

---

## 9. Communication & Governance (GOV)

| ID | Requirement Description | Role | Priority |
|---|---|---|---|
| **FR-GOV-01** | The system shall support broadcast announcements targeted at university-wide, department, or section audiences. | Admin/Teacher | **Must** |
| **FR-GOV-02** | The system shall deliver real-time notifications via WebSockets with persistent storage in PostgreSQL. | All | **Must** |
| **FR-GOV-03** | The system shall record an immutable audit log for sensitive academic actions (grade changes, role modifications). | Super Admin | **Must** |
