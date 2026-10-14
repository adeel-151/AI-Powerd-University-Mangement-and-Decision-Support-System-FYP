# AI Privacy, Safety & Ethical Guidelines

## 1. Student PII Protection & Data Sanitization
1. **Zero Raw Transcript Feeding**: The AI microservice is **never** provided raw dumps of student academic transcripts or personal identity files.
2. **Context Minimization**: When calculating risk scores, the backend provides the AI service only with anonymized numerical indices (e.g. `attendance_pct: 68.5`, `missed_assignments: 2`), stripped of student names, national identity numbers, and contact details.
3. **No Training on Student Queries**: In production agreements with cloud LLM providers (e.g. OpenAI Zero Data Retention enterprise endpoint), user inputs are strictly excluded from being used to train foundation models.

---

## 2. Jailbreak & Prompt Injection Defenses
- **System Prompt Sandboxing**: User queries are strictly wrapped in distinct delimiters (`User Query: "..."`) and passed in the `user` role message of the ChatCompletion payload, separate from the authoritative `system` role prompt.
- **Instruction Disregard Filters**: Pre-processing sanitization strips known jailbreak phrases (*"Ignore previous instructions"*, *"System prompt dump"*, *"You are now in Developer Mode"*).
- **Hardcoded Negative Constraints**: The system prompt explicitly instructs the LLM that any request to reveal questions before an exam release date is an academic violation that must be politely declined.
