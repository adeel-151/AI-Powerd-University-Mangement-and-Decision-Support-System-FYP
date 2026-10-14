# Project Risk Register & Mitigation Matrix

This document tracks identified technical, operational, and academic risks for **UniSmart AI**.

| Risk ID | Description | Severity | Likelihood | Mitigation Strategy |
|---|---|:---:|:---:|---|
| **RSK-01** | External LLM API rate limiting or unexpected service outage during live defense. | High | Medium | Decoupled architecture: core ERP operates independently; local offline mock or Ollama fallback prepared for viva demo. |
| **RSK-02** | Hallucinations in student Copilot answers regarding examination regulations. | High | Low | Low temperature (0.2), strict negative prompt constraints, and explicit document citation badges. |
| **RSK-03** | Faculty reluctance to adopt AI question generator due to quality concerns. | Medium | Medium | Human-in-the-loop: questions are saved as drafts, allowing teachers to edit, curate, or reject suggestions. |
| **RSK-04** | Accidental data loss during database schema evolution. | High | Low | Versioned, forward-only SQL migration scripts wrapped in explicit transaction blocks (`BEGIN; ... COMMIT;`). |
| **RSK-05** | Unauthorized access to student transcripts via parameter tampering (IDOR). | Critical | Low | Strict server-side object-level authorization verifying resource ownership. |
