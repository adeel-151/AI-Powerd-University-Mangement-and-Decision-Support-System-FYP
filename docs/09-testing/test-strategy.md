# Test Strategy

## 1. Quality Assurance Philosophy
**UniSmart AI** follows a multi-tier testing pyramid to guarantee reliability across core transactional ERP workflows, security boundaries, and AI intelligence pipelines.

```
                  /\
                 /  \
                / E2E\           (Playwright / Cypress Workflows)
               /------\
              /Security\         (RBAC & Boundary Isolation Tests)
             /----------\
            / Integration\       (Cross-Service & Transaction Tests)
           /--------------\
          /   Unit Tests   \     (Jest / Supertest / Pytest)
         /------------------\
```

---

## 2. Test Layers & Tools

| Test Level | Tooling | Target Scope |
|---|---|---|
| **Unit Testing** | Jest (Node.js), Pytest (Python) | Service utility functions, GPA calculations, prompt formatters, DTO mappings. |
| **Integration Testing**| Supertest + PostgreSQL test DB | Transactional integrity, attendance duplicate rejection, timetable collision detection. |
| **Security & Boundary**| Automated test suites | Cross-student transcript access rejection, prompt injection containment, SQL injection prevention. |
| **End-to-End (E2E)** | Playwright | Full browser user journeys (Login -> Roll Call -> Warning Notification -> Dashboard). |
| **AI Evaluation** | Pytest + ChromaDB | Groundedness score, question quality, latency benchmarks. |

---

## 3. Code Coverage & Quality Targets
- **Core Business Logic Services**: Minimum 85% branch coverage.
- **Security & Authorization Middleware**: 100% path coverage.
- **Relational Constraints**: 100% verified through negative integration test cases.
