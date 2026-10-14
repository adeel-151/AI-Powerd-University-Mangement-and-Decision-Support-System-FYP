# AI Capabilities and Responsible AI Design

This document details the artificial intelligence features, evaluation framework, prompting patterns, and ethical safeguards in **UniSmart AI**, strictly reflecting **Chapter 7 of the Master FYP Specification Document**.

---

## 1. AI Capability Map (Master Chapter 7.1)

| Capability | Input | Output | Human Control | Priority |
|---|---|---|---|---|
| **University Copilot** | Authorized university data + user question | Grounded natural-language answer + sources/context | User verifies; backend controls retrieval permissions | **P0** |
| **Question Generator** | Course / topic / difficulty / type | Draft questions + answers/explanations | Teacher must approve before publication | **P0** |
| **Complaint Classifier** | Complaint text + metadata | Category, priority, routing suggestion | Admin can edit/override | **P1** |
| **Attendance Risk** | Attendance + authorized academic features | Risk band + contributing factors | Advisory only; no automatic punitive action | **P1** |
| **Performance Insight** | Course results + trends | Summary and early-warning insight | Teacher/admin review required | **P1** |
| **Timetable Assistant** | Sections + rooms + availability + constraints | Candidate schedules + conflict report | Admin approves final schedule | **P1** |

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
