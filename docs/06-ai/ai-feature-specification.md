# AI Feature Specifications

## 1. Overview of AI Modules
In **UniSmart AI**, artificial intelligence is purposefully deployed not as a novelty, but as an embedded, permission-governed decision support engine. The platform incorporates four specialized AI features:

1. **University Policy & Academic Copilot (RAG)**
2. **Bloom's Taxonomy Assessment Question Generator**
3. **Automated Complaint Classification & Urgency Triage**
4. **Early-Warning Student Retention Risk Scorer**

---

## 2. Feature 1: University Policy & Academic Copilot (RAG)
- **Objective**: Provide students, faculty, and administrators with 24/7 instant, accurate answers regarding degree requirements, withdrawal deadlines, grading curves, and disciplinary bylaws.
- **Underlying Technology**: Retrieval-Augmented Generation (RAG) using LangChain, `sentence-transformers/all-MiniLM-L6-v2` embeddings, and ChromaDB vector store.
- **Novelty**: Permission-bounded chunk filtering. Context chunks carry visibility metadata; the vector query strictly excludes chunks the caller's role is not authorized to inspect.

---

## 3. Feature 2: Bloom's Taxonomy Assessment Question Generator
- **Objective**: Assist faculty members in generating high-quality quizzes and exam questions mapped to specific topics and cognitive levels (Remember, Understand, Apply, Analyze).
- **Format**: Generates Multiple Choice Questions (with 4 distinct distractors and explanations), short questions, and scenario challenges in rigid JSON.
- **Safety Policy**: "Draft-by-default". Generated questions are never visible to students or automatically inserted into active exams until explicitly reviewed, modified, and approved by the course teacher.

---

## 4. Feature 3: Automated Complaint Triage & Urgency Scorer
- **Objective**: Automatically analyze the free-text description of student complaints to accelerate institutional response times.
- **NLP Capabilities**:
  - **Categorization**: Routes complaints to `infrastructure`, `academic`, `administrative`, or `harassment` departments.
  - **Urgency Scoring**: Evaluates severity on a 1–5 scale based on safety risks and academic deadlines.
  - **Action Recommendation**: Suggests initial resolution actions for HOD review.

---

## 5. Feature 4: Early-Warning Student Retention Risk Scorer
- **Objective**: Prevent course debarment and academic probation by identifying at-risk students 4 to 6 weeks before final examinations.
- **Algorithmic Model**: Combines attendance trend regressions, unsubmitted coursework counts, and continuous assessment scores into an advisory risk index.
- **Ethical Safeguard**: Scores are purely advisory indicators for student counseling; they never trigger automated punitive sanctions.
