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

## 3. Password Storage, Session Revocation & WebSocket Auth
- **Password Hashing**: `bcryptjs` (`cost: 10`), zero password logging or serialization.
- **Persistent Device Sessions (`user_sessions`)**: Refresh tokens are hashed and stored in `user_sessions` supporting single-session logout and remote revocation (`POST /api/v1/profile/sessions/revoke-others`).
- **Two-Factor OTP Challenges (`two_factor_challenges`) & Password Reset (`password_reset_tokens`)**: Time-limited hashed verification codes for 2FA sign-in and password resets.
- **WebSocket Authentication Hardening**: Clients connect to `/ws` with zero JWT tokens in URL query parameters (`?token=` removed) and send `{ type: 'auth', token }` in the initial WebSocket message frame; unauthenticated sockets close cleanly after 8 seconds (`4001`).
