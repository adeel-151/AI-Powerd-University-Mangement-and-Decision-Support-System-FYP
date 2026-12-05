# Security Testing

Automated security controls are validated through `backend/src/tests/security/security.test.js` alongside dedicated authentication unit suites (`password.test.js`, `token.test.js`) and WebSocket resilience tests (`resilience-realtime.test.js`).

---

## 1. Automated Security Test Suites

| File | Coverage Area |
| :--- | :--- |
| `backend/src/tests/security/security.test.js` | RBAC route guards, cross-user object-level authorization checks, unauthenticated request rejection (`401`), privilege escalation denial (`403`), and security middleware headers. |
| `backend/src/tests/unit/password.test.js` | Bcrypt password hashing integrity, salt uniqueness, and mismatch rejection. |
| `backend/src/tests/unit/token.test.js` | JWT access & refresh token signing, expiration enforcement, secret verification, and claim decoding. |
| `backend/src/tests/unit/resilience-realtime.test.js` | WebSocket room targeting and `O(1)` dispatch behavior without cross-role/cross-user socket leakage. |

---

## 2. Implemented & Verified Threat Controls

1. **Object-Level Access Control (IDOR Prevention)**:
   - Students accessing another student's grades, attendance, fees, complaints, or AI risk telemetry are rejected with `403 Forbidden`.
   - Teachers are scoped strictly to sections assigned to them.
   - Department Admins are scoped to entities belonging to their assigned `department_id`.
2. **WebSocket First-Frame JWT Authentication**:
   - WebSocket handshakes at `/ws` do **not** read `?token=` query strings from URLs or server logs.
   - Connections must send an `auth` frame bearing a valid JWT within the 5-second timeout window or the socket is closed with code `4001`.
3. **Session & 2FA Controls**:
   - Refresh tokens are persisted in `user_sessions` and can be invalidated via logout or `POST /api/v1/profile/sessions/revoke-others`.
   - 2FA OTP challenges (`two_factor_challenges`) and password reset tokens (`password_reset_tokens`) enforce expiration and single-use consumption.
4. **AI Service Boundary & Context Enforcement**:
   - Express attaches the verified actor role and department context from the JWT before calling FastAPI with `X-AI-Service-Secret`; raw client prompts cannot override authorization context.
5. **Query & Transport Hardening**:
   - PostgreSQL queries use parameterized bindings (`$1, $2, ...`) via `pg`.
   - Helmet HTTP security headers, strict CORS origin allowlisting (`FRONTEND_ORIGIN`), and rate limiting protect public auth endpoints.

---

## 3. Execution Command

```powershell
# Run security test suite along with backend suites
npm run test:backend
```
