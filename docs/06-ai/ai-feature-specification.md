# AI Capabilities and Responsible AI Design

This document details the artificial intelligence features, evaluation framework, prompting patterns, and ethical safeguards in **UniSmart AI**, strictly reflecting **Chapter 7 of the Master FYP Specification Document**.

---

## 1. AI Capability Map (Master Chapter 7.1)

| Capability | Input | Output | Human Control | Priority |
|---|---|---|---|---|
| **University Copilot (Sync + SSE Stream)** | Authorized university records + RAG corpus + user prompt | Progressive SSE events (`status`, `sources`, `delta`, `done`) or grounded JSON reply | User verifies; Node.js backend controls DB retrieval permissions | **P0** |
| **Question Generator** | Course / topic / difficulty / Bloom level | Draft questions + options + explanations (`draft` status) | Teacher reviews & approves (`PATCH /questions/:id/approve`) before exam use | **P0** |
| **Complaint Triage** | Complaint title + description | Predicted category, urgency score, priority, routing advice | Admin can override category/priority on resolution | **P1** |
| **Attendance & Attrition Risk** | Attendance %, CGPA, failed courses, late submissions | Risk band + score + contributing factors (sync or async `202` job) | Advisory only; teacher/admin manually dispatches warnings | **P1** |
| **Timetable Assistant (CSP)** | Unscheduled sections + rooms + days + constraints | Conflict-free candidate slots + dry-run/draft/commit modes | Admin approves drafted slots before student publish | **P1** |
| **Exam Proctoring Telemetry** | Exam session behavioral telemetry events | Integrity score, cheat probability, flagged risk band | Real-time `proctoring_alert` WebSocket push + mandatory human review | **P1** |

---

## 2. AI University Copilot (Master Chapter 7.2)
The Copilot uses Retrieval-Augmented Generation (RAG) or an equivalent grounded approach for institutional knowledge. Instead of asking a general model to guess university policies, the system retrieves approved documents or structured records relevant to the question and generates an answer from that context. The final response clearly distinguishes retrieved facts from generated guidance.

---

## 3. Permission-Aware Retrieval (Master Chapter 7.3)
A critical architecture rule is that the AI service must never become a shortcut around authorization. The Node.js/Express backend determines what the current user is allowed to access before any document or database content is placed into the AI prompt.  
- A student may retrieve their own attendance but not another student’s private academic record.
- A teacher may retrieve data for assigned sections but not unrestricted institutional data.
- The AI service has zero direct, unauthenticated access to the primary database.

---

## 4. AI Prompting Pattern (Master Chapter 7.4)
The standard prompt composition follows the strict sequential pipeline:
```
System Policy -> Role/Permission Summary -> Retrieved Context -> User Question -> Response Constraints
```
The response must be concise, avoid fabricating missing facts, explicitly state when information is unavailable, and cite or name the institutional source where the implementation supports it.

---

## 5. AI Evaluation (Master Chapter 7.5)

| Metric | Definition | Target Direction |
|---|---|---|
| **Groundedness** | Percentage of factual answer content supported by retrieved context | Higher |
| **Task success** | Percentage of evaluated prompts that satisfy the intended user task | Higher |
| **False-answer rate** | Rate of confident answers unsupported by authorized data | Lower |
| **Human acceptance** | Reviewer rating of generated questions/classifications | Higher |
| **Latency** | Time from request to useful response | Lower |
| **Permission safety** | Unauthorized data exposure in adversarial tests | **Zero tolerance** |

---

## 6. AI Safety Rule (Master Chapter 7)
> [!CAUTION]
> **AI SAFETY RULE**  
> No AI feature should silently change a student record, publish grades, impose a disciplinary action, or disclose private information. High-impact actions remain deterministic and human-approved.
