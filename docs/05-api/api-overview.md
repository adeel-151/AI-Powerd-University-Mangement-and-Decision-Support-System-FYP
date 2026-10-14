# API and Integration Specification

This document defines the official REST conventions, endpoint catalog, standard response envelopes, and security controls for **UniSmart AI**, strictly reflecting **Chapter 10 of the Master FYP Specification Document**.

---

## 1. REST Conventions (Master Chapter 10.1)
- **Noun-Based Resources**: Use nouns for resources (e.g., `/api/v1/students`, `/api/v1/courses`, `/api/v1/attendance`).
- **HTTP Methods**: Use HTTP methods consistently: `GET`, `POST`, `PATCH`, `DELETE` where appropriate.
- **Envelope Standardization**: Return consistent JSON envelopes for both success and error payloads.
- **Pagination & Filtering**: Standardized query parameters (`page`, `limit`, `sort`, `filter`) on all list endpoints.
- **Explicit Field-Level Validation**: Explicit validation errors with field-level messages.
- **Contract Versioning**: Strict versioning prefix on all public routes (`/api/v1/...`).

---

## 2. Endpoint Catalog (Master Chapter 10.2)

| Area | Endpoint Examples | Access |
|---|---|---|
| **Auth** | `POST /api/v1/auth/login`<br>`POST /api/v1/auth/refresh`<br>`POST /api/v1/auth/logout` | Public / authenticated |
| **Users** | `GET /api/v1/users/me`<br>`PATCH /api/v1/users/me` | Authenticated |
| **Students** | `GET /api/v1/students`<br>`GET /api/v1/students/{id}` | Admin / scoped staff |
| **Courses** | `GET /api/v1/courses`<br>`POST /api/v1/courses` | Admin |
| **Sections** | `GET /api/v1/sections`<br>`POST /api/v1/sections` | Admin / Teacher scoped |
| **Attendance** | `POST /api/v1/attendance/sessions`<br>`POST /api/v1/attendance/records` | Teacher scoped |
| **Assessments** | `POST /api/v1/assignments`<br>`POST /api/v1/submissions` | Teacher / Student scoped |
| **Exams** | `GET /api/v1/exams`<br>`POST /api/v1/exams` | Admin / Teacher |
| **Timetable** | `GET /api/v1/timetable`<br>`POST /api/v1/timetable/generate` | Admin |
| **Complaints** | `POST /api/v1/complaints`<br>`PATCH /api/v1/complaints/{id}` | User / Admin scoped |
| **Notifications** | `GET /api/v1/notifications`<br>`PATCH /api/v1/notifications/{id}/read` | Authenticated |
| **Analytics** | `GET /api/v1/analytics/attendance`<br>`GET /api/v1/analytics/performance` | Scoped admin / teacher |
| **AI** | `POST /api/v1/ai/chat`<br>`POST /api/v1/ai/question-draft`<br>`POST /api/v1/ai/classify-complaint` | Permission-aware |

---

## 3. Standard Response Envelope (Master Chapter 10.3)

### Success Envelope
```json
{
  "success": true,
  "data": { },
  "meta": { "requestId": "req_8f1a-b32c" }
}
```

### Error Envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters provided.",
    "fields": {
      "courseId": "Course ID is required"
    }
  },
  "meta": { "requestId": "req_8f1a-b32c" }
}
```

---

## 4. API Security Controls (Master Chapter 10.4)
- **JWT / Session Validation Middleware**: Verifies token signature, expiry, and blacklist state.
- **Role and Permission Middleware**: Evaluates atomic permissions for user roles before route execution.
- **Object-Level Authorization**: Prevents IDOR-style vulnerabilities by validating resource ownership against `req.user`.
- **Request Body & Query Validation**: Strict input sanitization via schema validation.
- **Rate Limiting**: Tiered rate limits protecting authentication and AI inference endpoints from brute force and resource exhaustion.
- **Input Size & File Upload Controls**: Strict MIME type verification and size ceilings.
- **CORS Configuration**: Restricted strictly to approved frontend origins.
- **Security Headers & TLS**: Helmet-enforced headers (HSTS, CSP, X-Frame-Options) and HTTPS in deployment.
