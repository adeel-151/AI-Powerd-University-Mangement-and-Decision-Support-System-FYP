# Non-Functional Requirements (NFR)

This document establishes the quality attributes, performance benchmarks, security guarantees, and operational standards required of **UniSmart AI**.

---

## 1. Performance & Latency (PERF)

| ID | Specification | Benchmark Metric |
|---|---|---|
| **NFR-PERF-01** | Core transactional API response time (login, attendance roll call, grade lookup) | 95th percentile response time < 200 ms under standard load. |
| **NFR-PERF-02** | Initial page load and Time-to-Interactive (TTI) for web client | First Contentful Paint (FCP) < 1.2s; TTI < 2.5s over standard broadband. |
| **NFR-PERF-03** | AI Copilot RAG response latency | Streaming initial token < 1.5s; complete synthesized response < 4.0s. |
| **NFR-PERF-04** | Concurrent user capacity | Support at least 500 concurrent active web users on standard university server hardware. |
| **NFR-PERF-05** | Real-time WebSocket event dispatch latency | Notification delivery across open socket connections within 50 ms of database commit. |

---

## 2. Security & Privacy (SEC)

| ID | Specification | Enforcement Mechanism |
|---|---|---|
| **NFR-SEC-01** | Cryptographic token protection | JWT access tokens signed with HMAC-SHA256 (HS256) or RSA; 15-minute TTL; refresh tokens stored securely. |
| **NFR-SEC-02** | Credential protection at rest | User passwords hashed using bcrypt with salt rounds >= 10. Cleartext passwords never logged or stored. |
| **NFR-SEC-03** | SQL Injection prevention | 100% of database queries must utilize parameterized SQL statements via `pg`. Direct string concatenation into SQL is strictly forbidden. |
| **NFR-SEC-04** | Cross-Site Scripting (XSS) defense | React JSX automatic escaping, sanitized HTML output, and Content Security Policy (CSP) headers enabled via Helmet.js. |
| **NFR-SEC-05** | Object-level access control | Server-side validation verifying that users own the specific entity requested (e.g. teachers can only submit grades for sections they teach). |
| **NFR-SEC-06** | Transport encryption | All client-to-server and internal microservice communications utilize TLS 1.3 in production environments. |

---

## 3. Availability, Reliability & Resilience (REL)

| ID | Specification | Enforcement Mechanism |
|---|---|---|
| **NFR-REL-01** | System availability target | 99.5% operational uptime during active university academic semesters. |
| **NFR-REL-02** | Decoupled fault tolerance | Total failure or network partition of the Python AI service must not crash or halt core ERP functions (attendance, grading, timetable). |
| **NFR-REL-03** | Database ACID guarantees | All multi-table updates (e.g., enrollment transfers, exam result publishing) executed inside serializable or read-committed database transactions. |
| **NFR-REL-04** | Data durability and backup | Automated PostgreSQL pg_dump backups with verified recovery procedures. |

---

## 4. Usability & Accessibility (USE)

| ID | Specification | Enforcement Mechanism |
|---|---|---|
| **NFR-USE-01** | Accessibility standard | Compliance with Web Content Accessibility Guidelines (WCAG) 2.1 Level AA (color contrast >= 4.5:1, keyboard navigability). |
| **NFR-USE-02** | Responsive device support | Fully fluid layout supporting screen resolutions from mobile (375px) to ultra-wide desktop (1920px+). |
| **NFR-USE-03** | Error messaging clarity | Human-readable, actionable error messages returned in a consistent standard JSON error envelope with unique error codes. |

---

## 5. Maintainability & Scalability (MAINT)

| ID | Specification | Enforcement Mechanism |
|---|---|---|
| **NFR-MAINT-01**| Modular architecture | Strict boundary separation between routes, controllers, services, repositories, and data models. |
| **NFR-MAINT-02**| Code quality & linting | ESLint, Prettier, and PEP 8 formatting standards enforced across all commits. |
| **NFR-MAINT-03**| Database schema evolution | Database modifications managed exclusively through versioned, forward-only SQL migration scripts. |
