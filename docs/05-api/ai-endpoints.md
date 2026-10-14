# AI Microservice Endpoints

Internal base path: `http://localhost:8000/api/v1` (Invoked by Node.js backend with `X-AI-Service-Secret`)  
Public backend proxy path: `/api/v1/ai/*`

---

## 1. POST `/api/v1/ai/copilot/chat`
Conversational RAG endpoint answering academic and policy questions.

- **Access Level**: Authenticated users via backend gateway.

### Request Body:
```json
{
  "conversationId": "conv_891b",
  "query": "What is the policy for submitting a medical certificate after missing an exam?",
  "userContext": {
    "role": "student",
    "departmentId": "2",
    "programId": "1"
  }
}
```

### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_601",
  "data": {
    "answer": "According to Section 4.3 of the University Academic Regulations Handbook, a medical certificate must be issued by a registered medical practitioner and submitted to the Department Coordinator within 5 working days of the missed examination.",
    "citations": [
      {
        "documentTitle": "University Academic Regulations Handbook 2026",
        "section": "Section 4.3 - Excused Examination Absences",
        "page": 24
      }
    ],
    "groundednessScore": 0.94
  }
}
```

---

## 2. POST `/api/v1/ai/questions/generate`
Generates draft assessment questions mapped to Bloom's Taxonomy.

- **Access Level**: `teacher`

### Request Body:
```json
{
  "courseCode": "CS-201",
  "topic": "Binary Search Trees",
  "bloomsLevel": "apply",
  "questionType": "multiple_choice",
  "count": 3
}
```

### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_602",
  "data": {
    "questions": [
      {
        "questionText": "Given an empty BST, items 15, 10, 20, 8, 12 are inserted in order. What is the height of the resulting tree (counting edges)?",
        "options": ["2", "3", "4", "5"],
        "correctOption": "2",
        "explanation": "Root is 15. Level 1 has 10 and 20. Level 2 has 8 and 12. Maximum edges from root to deepest leaf is 2.",
        "bloomsLevel": "apply",
        "estimatedMinutes": 3,
        "isApproved": false,
        "status": "draft"
      }
    ]
  }
}
```

---

## 3. POST `/api/v1/ai/complaints/classify`
Classifies raw complaint text and assigns urgency scores.

- **Access Level**: Internal backend only.
