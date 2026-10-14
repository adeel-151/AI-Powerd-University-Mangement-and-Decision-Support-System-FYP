# Threat Model (STRIDE Methodology)

This document applies Microsoft's **STRIDE** threat modeling framework to analyze vulnerabilities, threat actors, and mitigation strategies for **UniSmart AI**.

---

## 1. STRIDE Analysis Matrix

| Threat Category | Potential Attack Vector in University ERP | Mitigation in UniSmart AI |
|---|---|---|
| **Spoofing** | Attacker impersonates a teacher to alter grades or attendance. | Dual-token JWT authentication with bcrypt password hashing; refresh tokens stored in HTTP-only SameSite=Strict cookies; IP and user-agent binding. |
| **Tampering** | Student intercepts and modifies exam score payload in transit; tampering with timetable records. | TLS 1.3 encryption on all transports; parameterized SQL queries prevent SQL injection; server-side re-validation of all grades before database commit. |
| **Repudiation** | Instructor denies having entered an incorrect grade; student claims they were marked absent falsely. | Immutable, append-only `audit_logs` table recording actor ID, client IP, timestamp, old value, and new value for every state modification. |
| **Information Disclosure** | Student accesses peer transcripts or exam question bank drafts via URL parameter tampering (IDOR). | Object-level authorization middleware verifying resource ownership; ChromaDB vector search metadata filter excludes confidential chunks from students. |
| **Denial of Service** | Malicious bot floods login API or exhausts AI microservice LLM tokens with automated scripts. | Express rate-limiting middleware (`express-rate-limit`); AI service request timeouts (30s max); decoupled architecture ensuring ERP remains online if AI throttles. |
| **Elevation of Privilege** | Student tampers with JWT role claim in client memory to become `super_admin`. | JWT signed with HMAC-SHA256 using server-side secret (`JWT_ACCESS_SECRET`); tamper attempts invalidate cryptographic signature, resulting in immediate HTTP 401. |

---

## 2. Insecure Direct Object Reference (IDOR) Defenses
To prevent IDOR vulnerabilities (e.g. changing `GET /api/v1/students/42/results` to `43`):
1. Routes check `req.user.role`.
2. If `role === 'student'`, the system overrides the route parameter with `req.user.studentId`, making it impossible for a student to view another student's record by manipulating URL integers.
