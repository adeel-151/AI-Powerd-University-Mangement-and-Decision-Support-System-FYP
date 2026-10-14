# University Copilot (RAG Architecture)

## 1. RAG Pipeline Overview

The **University Copilot** utilizes Retrieval-Augmented Generation (RAG) to ensure that conversational answers are grounded in official institutional documents, preventing model hallucination.

```
+-----------------------------------------------------------------------------------+
|                            INGESTION & INDEXING PHASE                             |
|                                                                                   |
|  [University PDF/DOCX Bylaws]                                                     |
|             |                                                                     |
|             v                                                                     |
|  [DocumentLoader (PyPDF / docx)] -> Extract text & attach document metadata       |
|             |                                                                     |
|             v                                                                     |
|  [Text Chunker] -> 500-token chunks with 50-token overlap                         |
|             |                                                                     |
|             v                                                                     |
|  [Embedding Model] -> sentence-transformers/all-MiniLM-L6-v2 (384 dims)           |
|             |                                                                     |
|             v                                                                     |
|  [ChromaDB Vector Store] -> Persisted vector database with role-level tags        |
+-----------------------------------------------------------------------------------+

+-----------------------------------------------------------------------------------+
|                             ONLINE QUERY PHASE                                    |
|                                                                                   |
|  User Query + User Context (Role, Department)                                     |
|             |                                                                     |
|             v                                                                     |
|  Query Embedding (384-dimensional dense vector)                                   |
|             |                                                                     |
|             v                                                                     |
|  ChromaDB Similarity Search with Metadata Filter ($in: permitted_roles)           |
|             |                                                                     |
|             v                                                                     |
|  Top-K Retrieved Chunks (K = 4, Similarity Threshold >= 0.72)                     |
|             |                                                                     |
|             v                                                                     |
|  Prompt Augmentation: Inject retrieved context into system prompt                 |
|             |                                                                     |
|             v                                                                     |
|  LLM Generation (Temperature = 0.2 for strict deterministic factual answers)       |
|             |                                                                     |
|             v                                                                     |
|  Attributed Response with Document Citations & Page References                    |
+-----------------------------------------------------------------------------------+
```

---

## 2. Ingestion & Chunking Strategy
- **Chunk Size**: 500 tokens. Chosen to capture complete regulatory clauses or policy sections without exceeding attention context.
- **Chunk Overlap**: 50 tokens (10%). Prevents critical sentences at chunk boundaries from being truncated.
- **Metadata Fields Attached**:
  - `document_id`: Unique identifier of the policy manual.
  - `document_title`: Human-readable title (e.g. *"Student Examination Code 2026"*).
  - `section_number`: Section identifier (e.g. *"Clause 7.2"*).
  - `page_number`: Original document page number.
  - `visibility_level`: Minimum clearance required (`public`, `student`, `teacher`, `admin`).
  - `department_id`: Department scope (`global` or department ID).

---

## 3. Groundedness Safeguards
1. **Low Temperature Setting**: LLM temperature is pinned at `0.2` to discourage creative embellishment.
2. **Mandatory Refusal Prompt**: If the cosine similarity between the query and the nearest chunk is below `0.70`, the system is instructed to answer:
   *"I could not find an official university policy addressing this topic in the knowledge base. Please consult your department coordinator or the Registrar's Office."*
3. **Citation Formatting**: Answers must format citations in standardized markdown badges: `[Source: Document Title, Section X.Y]`.
