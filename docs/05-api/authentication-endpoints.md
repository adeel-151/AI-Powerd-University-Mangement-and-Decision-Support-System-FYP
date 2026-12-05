# Authentication & Profile Security Endpoints

Base paths: `/api/v1/auth` and `/api/v1/profile`

---

## 1. Public & Session Endpoints (`/api/v1/auth`)

- **`POST /api/v1/auth/login`**: Authenticates email/password. Returns `{ accessToken, user }` (and sets `refreshToken` HTTP-only cookie + inserts `user_sessions` record) OR returns `{ requiresTwoFactor: true, challengeToken }` when 2FA is enabled.
- **`POST /api/v1/auth/verify-2fa`**: Verifies the 6-digit OTP challenge token against `two_factor_challenges` and completes sign-in.
- **`POST /api/v1/auth/forgot-password`**: Issues a hashed, time-limited one-time token in `password_reset_tokens` for valid active accounts.
- **`POST /api/v1/auth/reset-password`**: Consumes `{ token, newPassword }`, validates password complexity, updates hashed credentials, and invalidates existing sessions.
- **`POST /api/v1/auth/refresh`** (alias **`/refresh-token`**): Rotates the HTTP-only refresh cookie cleanly against non-revoked `user_sessions` rows and returns a fresh `accessToken`.
- **`POST /api/v1/auth/logout`**: Revokes the active session token and clears the refresh cookie.
- **`GET /api/v1/auth/me`**: Protected route returning current authenticated user identity, roles, and active permissions.
- **`POST /api/v1/auth/change-password`**: Protected route verifying the current password before hashing and saving a new password.

---

## 2. Profile, 2FA & Device Session Controls (`/api/v1/profile`)

- **`GET /api/v1/profile/me`** & **`PUT /api/v1/profile/me`**: Fetch and update allowed profile fields.
- **`POST /api/v1/profile/2fa/toggle`**: Enable or disable OTP-based two-factor sign-in for the user account.
- **`POST /api/v1/profile/notifications/preferences`**: Persist email/in-app/sound alert preferences.
- **`POST /api/v1/profile/sessions/revoke-others`**: Marks other active device sessions in `user_sessions` as `is_revoked = TRUE`.
- **`POST /api/v1/profile/requests`**, **`GET /api/v1/profile/requests`**, **`PATCH /api/v1/profile/requests/:id`**: Submit and admin-review formal student/staff record change requests.
