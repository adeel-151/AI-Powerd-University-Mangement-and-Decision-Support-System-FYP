# Permission-Aware Retrieval Architecture

## 1. Problem: The Security Flaw in Generic Enterprise RAG
Standard enterprise RAG implementations embed all organizational documents into a shared vector index and query it blindly. When a user submits a prompt, the system retrieves semantically relevant text regardless of whether the user possesses authorization to inspect that document. In an academic institution, this poses severe risks:
- Students querying for upcoming exam question papers.
- Students asking for peers' confidential disciplinary tribunal records.
- Faculty querying for tenure deliberations or salary benchmarks outside their domain.

---

## 2. UniSmart AI Solution: Two-Layer Permission Bounding

UniSmart AI solves this through a mandatory two-layer authorization filter:

### Layer 1: Ingress Scope Verification (Node.js Gateway)
The Node.js backend intercepts the chat request, validates the caller's JWT, and extracts:
- `user_id`: Authenticated user ID.
- `role`: Role (`student`, `teacher`, `department_admin`, `super_admin`).
- `department_id`: Associated academic department.

The backend packages this context securely into the internal request payload.

### Layer 2: Vector Metadata Query Filter (ChromaDB)
The Python AI microservice translates the user's role context into an explicit ChromaDB metadata filter:

```python
# ai-service/app/retrieval/retriever.py

def build_permission_filter(user_context: dict) -> dict:
    role = user_context.get("role")
    dept_id = str(user_context.get("department_id", "global"))

    if role == "student":
        allowed_visibilities = ["public", "student"]
    elif role == "teacher":
        allowed_visibilities = ["public", "student", "teacher"]
    elif role in ["department_admin", "super_admin"]:
        allowed_visibilities = ["public", "student", "teacher", "admin"]
    else:
        allowed_visibilities = ["public"]

    # ChromaDB metadata filter ensuring confidential chunks are omitted at vector search level
    return {
        "$and": [
            {"visibility_level": {"$in": allowed_visibilities}},
            {"$or": [
                {"department_id": "global"},
                {"department_id": dept_id}
            ]}
        ]
    }
```

---

## 3. Guarantees & Verification
- **Zero Chunk Leakage**: Chunks marked `visibility_level: "admin"` are mathematically excluded from the similarity ranking when a student queries the index.
- **Automated Security Tests**: A dedicated test suite (`tests/security/ai-data-boundaries.test.js`) executes prompt-injection and privilege-escalation queries to verify that confidential faculty policies are never returned in student responses.
