# AI Service Architecture

## 1. Overview
The **UniSmart AI Service** is an isolated Python microservice built with **FastAPI** and **LangChain**. It handles all machine learning, natural language processing, vector indexing, and generative AI workloads. It does not connect directly to the primary PostgreSQL transactional database; all communications are mediated by the Node.js backend API.

---

## 2. Component Pipeline Architecture

```
                               Backend API Request
                                      |
                                      v (HTTP JSON + Bearer AI Secret)
                    +------------------------------------+
                    |        FastAPI Router /api/v1      |
                    +------------------------------------+
                                      |
                         +------------+------------+
                         |                         |
                         v                         v
              [Copilot RAG Pipeline]     [Assessment Question Gen]
                         |                         |
            +------------+------------+            |
            |                         |            |
            v                         v            |
    [ChromaDB Vector Store]   [Metadata Filter]    |
    (Institutional Policies)  (Role Permission)    |
            |                         |            |
            +------------+------------+            |
                         |                         |
                         v                         v
            +----------------------------------------------+
            |               Prompt Engine                  |
            |  (System Guardrails + Verified Context Chunks)|
            +----------------------------------------------+
                                      |
                                      v
            +----------------------------------------------+
            |              LLM Provider Client             |
            |      (OpenAI / Azure / Local Ollama)         |
            +----------------------------------------------+
                                      |
                                      v
            +----------------------------------------------+
            |         Response Validation & JSON           |
            |         Schema Enforcer (Pydantic v2)        |
            +----------------------------------------------+
                                      |
                                      v
                              Structured JSON
```

---

## 3. Core Functional Capabilities

### 3.1 Permission-Aware RAG (Retrieval-Augmented Generation)
1. **Document Ingestion**: University regulations, bylaws, examination handbooks, and syllabi are chunked into 500-token segments with 50-token overlap using `RecursiveCharacterTextSplitter`.
2. **Embeddings**: Vector embeddings generated using `sentence-transformers/all-MiniLM-L6-v2` and indexed in ChromaDB.
3. **Permission Filter**: Each vector chunk contains metadata tags (`visibility_role: ["public", "student", "teacher", "admin"]`). When a student initiates a search, chunks marked for faculty/admin confidentiality are filtered out at the vector query stage.

### 3.2 Bloom's Taxonomy Question Generator
- Generates assessment questions (MCQs, short answer, coding challenges) mapped to cognitive levels (Remember, Understand, Apply, Analyze).
- Returns rigid JSON conforming to Pydantic schemas:
  - `question_text`: Statement
  - `options`: 4 distractors (for MCQ)
  - `correct_option`: Correct answer key
  - `explanation`: Pedagogical explanation
  - `blooms_level`: Target cognitive level
  - `estimated_minutes`: Recommended time to solve

### 3.3 NLP Complaint Triage & Sentiment Analysis
- Uses lightweight text classification to analyze student grievance text:
  - **Category**: Infrastructure, Academic, Harassment, Administration.
  - **Urgency Score**: 1 (Low) to 5 (Critical Emergency).
  - **Action Recommendation**: Suggested department office to forward complaint to.

### 3.4 Early Warning Risk Scorer
- Calculates a weighted composite risk index ($R \in [0, 100]$) based on:
  - Attendance deficit below 75% (Weight: 50%)
  - Continuous assessment submission deficit (Weight: 30%)
  - Grade point trend (Weight: 20%)
- Categorizes student risk as: `Low`, `Moderate`, or `Critical`.
