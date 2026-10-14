# UniSmart AI — Complete Project Documentation Index

Welcome to the official documentation repository for **UniSmart AI: AI-Powered University Management & Decision Support System (Final Year Project)**.

This documentation serves as the single source of truth for software engineers, academic supervisors, project evaluators, and system administrators.

---

## 📚 Documentation Navigation Structure

The documentation is organized into 14 structured chapters matching software engineering and academic FYP standards:

| Section | Topic | Description | Key Documents |
|---|---|---|---|
| **01** | [Project Overview](./01-project-overview/) | Problem statement, aims, objectives, and scope | [Project Proposal](./01-project-overview/project-proposal.md) • [Objectives](./01-project-overview/aims-objectives.md) |
| **02** | [Requirements Engineering](./02-requirements/) | SRS, functional/non-functional requirements, use cases | [SRS Document](./02-requirements/software-requirements-specification.md) • [User Stories](./02-requirements/user-stories.md) |
| **03** | [System Architecture](./03-architecture/) | Multi-tier architecture, data flow, C4 diagrams | [Architecture Overview](./03-architecture/system-architecture.md) • [ADRs](./03-architecture/architecture-decisions.md) |
| **04** | [Database Design](./04-database/) | PostgreSQL relational schema, 3NF models, ERD | [Database Design](./04-database/database-design.md) • [ERD Diagram](./04-database/entity-relationship-diagram.mmd) |
| **05** | [API Specification](./05-api/) | REST API v1 contracts, error codes, OpenAPI spec | [API Overview](./05-api/api-overview.md) • [OpenAPI YAML](./05-api/openapi.yaml) |
| **06** | [AI & Decision Support](./06-ai/) | RAG Copilot, question generation, safety & governance | [AI Specification](./06-ai/ai-feature-specification.md) • [RAG Design](./06-ai/university-copilot-rag.md) |
| **07** | [Security & Governance](./07-security/) | JWT, RBAC, object-level security, threat modeling | [RBAC Matrix](./07-security/role-permission-matrix.md) • [Threat Model](./07-security/threat-model.md) |
| **08** | [UI / UX Design](./08-ui-ux/) | Design system, role navigation, accessibility | [Design System](./08-ui-ux/design-system.md) • [Screen Inventory](./08-ui-ux/screen-inventory.md) |
| **09** | [Testing & Quality](./09-testing/) | Test strategy, test cases, automated testing | [Test Strategy](./09-testing/test-strategy.md) • [Test Cases](./09-testing/test-cases.md) |
| **10** | [Deployment & Operations](./10-deployment-operations/) | Local installation, environment variables, Docker | [Local Setup](./10-deployment-operations/local-setup.md) • [Env Reference](./10-deployment-operations/environment-variables.md) |
| **11** | [Project Management](./11-project-management/) | Milestones, roadmap, risk register | [Roadmap](./11-project-management/implementation-roadmap.md) • [Risk Register](./11-project-management/risk-register.md) |
| **12** | [User Manuals](./12-user-manual/) | User guides for Student, Teacher, HOD, Admin | [Student Guide](./12-user-manual/student-guide.md) • [Teacher Guide](./12-user-manual/teacher-guide.md) |
| **13** | [FYP Submission](./13-fyp-submission/) | Viva defense, demo script, presentation outline | [Viva Questions](./13-fyp-submission/viva-questions.md) • [Demo Script](./13-fyp-submission/demo-script.md) |
| **Ref**| [References & Glossary](./references/) | Academic citations, tech citations, glossary | [Glossary](./references/glossary.md) • [Citations](./references/technical-references.md) |

---

## 🎯 Recommended Reading Order

### For Project Evaluators & Supervisors
1. [01-project-overview/project-proposal.md](./01-project-overview/project-proposal.md) — High-level summary of the FYP.
2. [02-requirements/software-requirements-specification.md](./02-requirements/software-requirements-specification.md) — Requirements specifications.
3. [03-architecture/system-architecture.md](./03-architecture/system-architecture.md) — Technical solution design.
4. [06-ai/ai-feature-specification.md](./06-ai/ai-feature-specification.md) — Novel AI contributions and safety constraints.
5. [13-fyp-submission/final-acceptance-checklist.md](./13-fyp-submission/final-acceptance-checklist.md) — Defense verification checklist.

### For Software Engineers & Developers
1. [10-deployment-operations/local-setup.md](./10-deployment-operations/local-setup.md) — Setup your local machine.
2. [03-architecture/system-architecture.md](./03-architecture/system-architecture.md) — Understand request flow and layers.
3. [04-database/database-design.md](./04-database/database-design.md) — PostgreSQL schema and entity rules.
4. [05-api/api-overview.md](./05-api/api-overview.md) — Endpoint patterns and response envelope.
5. [07-security/role-permission-matrix.md](./07-security/role-permission-matrix.md) — RBAC and object-level permissions.

---

## ⚖️ Project Core Principles & Constraints
- **Strict Separation of Concerns**: Core university management workflows (Node.js/Express + PostgreSQL) remain 100% operational even if the Python AI service is unavailable.
- **Permission-Aware AI**: The AI service never bypasses university authorization rules. Context passed to LLMs is strictly bounded by the authenticated user's permissions.
- **Human-in-the-Loop**: AI suggestions (e.g., question drafts, risk scores, complaint triage) are advisory and require human confirmation before final academic or disciplinary actions.
- **Single Source of Truth**: PostgreSQL with relational constraints, transactions, and foreign keys is the sole authoritative data store. MongoDB is not used.
