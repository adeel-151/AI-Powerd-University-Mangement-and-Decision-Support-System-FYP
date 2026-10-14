# Authentication & Session Security Specification

## 1. Dual-Token Architecture

**UniSmart AI** implements an industry-standard dual-token authentication scheme to balance security and usability.

```
+-----------------------------------------------------------------------------------+
|                           AUTHENTICATION TOKEN MODEL                              |
|                                                                                   |
|  1. ACCESS TOKEN (Short-Lived):                                                   |
|     - Lifetime: 15 minutes (900 seconds)                                          |
|     - Storage: React Application Memory (Zustand Auth Store)                     |
|     - Delivery: Authorization Header (`Bearer ey...`)                             |
|     - Vulnerability Defense: Not stored in LocalStorage, preventing XSS theft.    |
|                                                                                   |
|  2. REFRESH TOKEN (Long-Lived):                                                   |
|     - Lifetime: 7 days (604,800 seconds)                                          |
|     - Storage: HTTP-Only, Secure, SameSite=Strict Cookie                          |
|     - Delivery: Automatically transmitted by browser only to `/api/v1/auth/*`     |
|     - Vulnerability Defense: JavaScript cannot read cookie, preventing XSS;       |
|       SameSite=Strict prevents Cross-Site Request Forgery (CSRF).                |
+-----------------------------------------------------------------------------------+
```

---

## 2. Silent Token Rotation Flow
1. React client detects access token expiry or receives an HTTP 401 Unauthorized response from a protected API call.
2. The Axios response interceptor pauses active requests and invokes `POST /api/v1/auth/refresh`.
3. Browser automatically attaches the `refreshToken` HTTP-only cookie.
4. The server validates the refresh token, verifies the user is still active in the database, generates a **new** access token and a **new** refresh token, invalidates the old refresh token, and responds with HTTP 200.
5. Axios updates the memory store and replays the paused request seamlessly.

---

## 3. Password Storage & Hashing
- **Algorithm**: `bcrypt`
- **Cost Factor / Salt Rounds**: `10` (approx. 100ms calculation time per hash).
- **Enforcement**: Passwords are never logged in Winston error traces, never serialized in API responses, and never stored in plain text.
