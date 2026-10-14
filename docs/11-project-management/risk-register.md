# Risk Management and Contingency Planning

This document tracks identified technical, operational, and institutional risks for **UniSmart AI**, exactly matching **Chapter 16 of the Master FYP Specification Document**.

---

## 1. Master Risk Matrix

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| **AI provider outage** | High | Medium | Graceful fallback; core university features work without AI. |
| **Model hallucination** | High | Medium | Grounded retrieval, prompt constraints, citations/context, human review. |
| **Unauthorized data exposure** | Very High | Low/Medium | Server-side RBAC, object-level authorization, adversarial tests, minimum-data retrieval. |
| **Scope creep** | High | High | P0/P1/P2 prioritization; freeze MVP before polishing. |
| **Database inconsistency** | High | Medium | Constraints, transactions, integration tests, backups. |
| **Deployment instability** | Medium | Medium | Staging environment, health checks, reproducible configuration. |
| **Performance bottlenecks** | Medium | Medium | Pagination, indexes, caching where measured, load testing. |
| **Insufficient FYP time** | High | Medium | Build core first; make advanced AI modular and optional. |
| **AI cost exceeds budget** | Medium | Medium | Limit context, caching, smaller models for classification, usage quotas. |
| **Poor user adoption** | Medium | Medium | Task-focused UX, pilot feedback, reduce unnecessary screens. |

---

## 2. Contingency Strategy (Master Chapter 16.1)
If advanced AI features prove unreliable, the project still qualifies as a strong software engineering FYP because the core platform remains complete. The AI scope can be reduced to grounded Q&A, question drafting, and deterministic rule-based analytics, while preserving the architecture for future model improvements.
