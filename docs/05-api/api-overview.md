# REST API Overview & Conventions

## 1. API Principles & Standards
The **UniSmart AI** RESTful API is organized around standard resource-oriented URLs, HTTP status codes, and unified JSON response envelopes.

- **Base URL**: `http://localhost:5000/api/v1` (Production: `https://unismart.edu/api/v1`)
- **Transport**: HTTPS (TLS 1.3)
- **Data Format**: `application/json` (UTF-8)
- **Authentication**: Bearer Token via `Authorization: Bearer <JWT>` header
- **Pagination**: Zero-indexed or One-indexed query params `?page=1&limit=20`

---

## 2. Standard HTTP Status Codes

| Code | Status | Meaning |
|---|---|---|
| **200** | OK | Request succeeded; response payload returned in `data`. |
| **201** | Created | Resource successfully created (e.g. attendance session, assignment). |
| **204** | No Content | Action succeeded with no body returned (e.g. DELETE). |
| **400** | Bad Request | Malformed JSON or syntax failure. |
| **401** | Unauthorized | Missing, expired, or invalid JWT access token. |
| **403** | Forbidden | Valid token, but user lacks permission or object ownership. |
| **404** | Not Found | Target entity does not exist in the database. |
| **409** | Conflict | Duplicate record conflict (e.g. attendance already marked). |
| **422** | Unprocessable Entity | Payload failed schema validation or business constraints. |
| **429** | Too Many Requests | Rate limit exceeded. |
| **500** | Internal Server Error | Unhandled server exception (logged with Request ID). |

---

## 3. Standard Response Envelopes

### 3.1 Success Envelope
```json
{
  "success": true,
  "requestId": "req_3a7b1c-4e8f",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "totalCount": 125,
    "totalPages": 7
  }
}
```

### 3.2 Error Envelope
```json
{
  "success": false,
  "requestId": "req_3a7b1c-4e8f",
  "error": {
    "code": "ENTITY_NOT_FOUND",
    "message": "Student with roll number BSCS-F22-042 was not found.",
    "details": null
  }
}
```
