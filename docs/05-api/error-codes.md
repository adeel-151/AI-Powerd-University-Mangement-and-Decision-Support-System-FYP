# Standard API Error Codes

This document enumerates the standardized application error codes returned by **UniSmart AI** inside the `error.code` attribute of the JSON error envelope.

| Error Code | HTTP Status | Description |
|---|---|---|
| **`UNAUTHENTICATED`** | 401 | Missing, malformed, or expired access token. |
| **`INVALID_CREDENTIALS`** | 401 | Email or password combination is incorrect. |
| **`REFRESH_TOKEN_EXPIRED`** | 401 | Refresh token is expired or revoked; re-login required. |
| **`FORBIDDEN_ROLE`** | 403 | Caller's role does not permit access to this endpoint. |
| **`OBJECT_ACCESS_DENIED`** | 403 | User does not own or have rights to the specified record. |
| **`ENTITY_NOT_FOUND`** | 404 | Target entity ID does not exist in the database. |
| **`DUPLICATE_ENTITY`** | 409 | Unique constraint violation (e.g. duplicate email or course code). |
| **`ATTENDANCE_ALREADY_RECORDED`** | 409 | Attendance for this section, date, and slot was already recorded. |
| **`TIMETABLE_ROOM_CONFLICT`** | 422 | The selected room is already occupied during this time window. |
| **`TIMETABLE_TEACHER_CONFLICT`** | 422 | The assigned teacher is already lecturing elsewhere during this slot. |
| **`VALIDATION_ERROR`** | 422 | Request payload failed schema validation checks. |
| **`RATE_LIMIT_EXCEEDED`** | 429 | Client sent too many requests in a given time frame. |
| **`AI_SERVICE_UNAVAILABLE`** | 503 | Python AI service is unreachable; core ERP remains operational. |
| **`INTERNAL_SERVER_ERROR`** | 500 | Unhandled server exception. Check logs using Request ID. |
