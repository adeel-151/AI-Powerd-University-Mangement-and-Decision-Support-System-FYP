# UniSmart AI — Complete Project Documentation

Welcome to the official documentation repository for **UniSmart AI: AI-Powered University Management & Decision Support System (Final Year Project 2026)**.

This documentation serves as the single source of truth for software engineers, academic supervisors, project evaluators, and system administrators.

> [!IMPORTANT]
> **Master Specification & Implementation Addendum**:  
> For the comprehensive FYP document covering Chapters 1–20 and Appendices A–D (Implementation & Verification Addendum), refer directly to [UNISMART_AI_MASTER_PROJECT_DOCUMENT.md](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md).

---

## 📚 Master Chapter Index & Navigation

The documentation is organized across 20 core chapters and appendices in strict alignment with the master specification:

| Chapter | Topic | Description | Master Reference |
|---|---|---|---|
| **Ch 01** | [Executive Summary](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#1-executive-summary) | High-level positioning, outcomes, and success definition | [Executive Summary](./01-project-overview/project-proposal.md) |
| **Ch 02** | [Introduction & Background](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#2-introduction-and-background) | Vision, interconnected university workflows, core design principles | [Project Overview](./01-project-overview/) |
| **Ch 03** | [Problem Statement & Opportunity](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#3-problem-statement-and-opportunity) | Institutional pain points, responses, measurable indicators, engineering challenge | [Problem Statement](./01-project-overview/problem-statement.md) |
| **Ch 04** | [Aim, Objectives & Success Criteria](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#4-aim-objectives-and-success-criteria) | SMART objectives (O1–O7), verification outcomes, criteria | [Objectives](./01-project-overview/aims-objectives.md) |
| **Ch 05** | [Scope, Stakeholders & Assumptions](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#5-scope-stakeholders-and-assumptions) | In-scope, out-of-scope for MVP, stakeholder needs, key assumptions | [Scope & Limitations](./01-project-overview/scope-and-limitations.md) |
| **Ch 06** | [System Modules & Functional Spec](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#6-system-modules-and-functional-specification) | IAM, Student, Teacher, Admin, Attendance, Assessment, Timetable, Complaints, Notifications | [SRS](./02-requirements/software-requirements-specification.md) • [Functional Spec](./02-requirements/functional-requirements.md) |
| **Ch 07** | [AI Capabilities & Responsible AI](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#7-ai-capabilities-and-responsible-ai-design) | Capability map (P0/P1), RAG Copilot, permission-aware retrieval, prompting pattern, AI evaluation, safety rule | [AI Specification](./06-ai/ai-feature-specification.md) • [Copilot RAG](./06-ai/university-copilot-rag.md) |
| **Ch 08** | [System Architecture & Technical Design](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#8-system-architecture-and-technical-design) | Logical architecture, frontend/backend layer structure, design rules, WebSockets, AI boundary, request flow | [System Architecture](./03-architecture/system-architecture.md) |
| **Ch 09** | [Database Design](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#9-database-design) | 21 core entities, relational mapping, integrity rules, indexing strategy | [Database Design](./04-database/database-design.md) • [Data Dictionary](./04-database/data-dictionary.md) |
| **Ch 10** | [API & Integration Specification](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#10-api-and-integration-specification) | REST conventions, endpoint catalog, standard response envelope, security controls | [API Overview](./05-api/api-overview.md) • [OpenAPI YAML](./05-api/openapi.yaml) |
| **Ch 11** | [UX & Interface Design](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#11-user-experience-and-interface-design) | Design language (SaaS palette), role navigation matrix, key screens, accessibility | [Design System](./08-ui-ux/design-system.md) • [Screen Inventory](./08-ui-ux/screen-inventory.md) |
| **Ch 12** | [Security, Privacy & Governance](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#12-security-privacy-and-governance) | Security model, authentication, authorization matrix, privacy, auditability | [Role-Permission Matrix](./07-security/role-permission-matrix.md) • [Threat Model](./07-security/threat-model.md) |
| **Ch 13** | [Testing & Quality Assurance](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#13-testing-and-quality-assurance) | 7 test levels, representative acceptance tests (TC-01 to TC-12), Definition of Done | [Test Strategy](./09-testing/test-strategy.md) • [Test Cases](./09-testing/test-cases.md) |
| **Ch 14** | [Deployment & Operations](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#14-deployment-and-operations) | Recommended topology (Vercel, Render/Railway, PostgreSQL, FastAPI), environments, secrets, backup, observability | [Deployment Guide](./10-deployment-operations/deployment-guide.md) • [Local Setup](./10-deployment-operations/local-setup.md) |
| **Ch 15** | [Project Plan & Milestones](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#15-project-plan-and-milestones) | 20-week schedule, weekly engineering rhythm, MVP priority (P0/P1/P2) | [Implementation Roadmap](./11-project-management/implementation-roadmap.md) • [Milestones](./11-project-management/milestones.md) |
| **Ch 16** | [Risk Management & Contingency](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#16-risk-management-and-contingency-planning) | 10 risk vectors with impact, likelihood & mitigation, contingency strategy | [Risk Register](./11-project-management/risk-register.md) |
| **Ch 17** | [Evaluation, Demo & FYP Defense](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#17-evaluation-demonstration-and-fyp-defense) | Evaluation weights, 9-step demo storyboard, 12 viva defense questions, defense positioning | [Viva Questions](./13-fyp-submission/viva-questions.md) • [Demo Script](./13-fyp-submission/demo-script.md) |
| **Ch 18** | [Future Roadmap](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#18-future-roadmap) | Post-FYP enhancements (PWA, multilingual, solvers), research extensions | [Implementation Roadmap](./11-project-management/implementation-roadmap.md) |
| **Ch 19** | [Conclusion](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#19-conclusion) | Synthesis of engineering quality, decoupled AI, and final recommendations | [Project Proposal](./01-project-overview/project-proposal.md) |
| **Ch 20** | [References & Technical Resources](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#20-references-and-technical-resources) | Primary references (React, Node, Express, Postgres, OWASP, NIST, WCAG) | [Technical References](./references/technical-references.md) |
| **App A** | [Appendix A — Repository Structure](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#appendix-a---suggested-repository-structure) | Folder organization across frontend, backend, AI service, database, docs | [Root README](../README.md) |
| **App B** | [Appendix B — Recommended First Build Order](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#appendix-b---recommended-first-build-order) | Phased implementation order from setup to defense rehearsal | [Milestones](./11-project-management/milestones.md) |
| **App C** | [Appendix C — Project Acceptance Checklist](./UNISMART_AI_MASTER_PROJECT_DOCUMENT.md#appendix-c---project-acceptance-checklist) | 17-point verification checklist for viva readiness | [Final Acceptance Checklist](./13-fyp-submission/final-acceptance-checklist.md) |

---

## ⚖️ Project Core Principles & Constraints
1. **Scope Principle**: Prioritize a small number of deeply implemented workflows over a large number of superficial screens.
2. **Deterministic Records, Probabilistic AI**: Authoritative university records are managed deterministically by Node.js + Express.js and PostgreSQL. AI output is strictly assistive and probabilistic.
3. **Permission-Aware Retrieval**: The AI service never bypasses university authorization rules. The Node.js/Express backend filters and permits context before placing it into the AI prompt.
4. **Human-in-the-Loop**: Generated outputs (assessment questions, complaint categories, risk estimates) require human review. No AI feature silently alters academic records, publishes grades, or takes punitive actions.
5. **Decoupled Resilience**: Core university operational workflows (roll call, registration, grading) remain fully functional if the AI service experiences downtime.
