# Authentication Endpoints

Base path: `/api/v1/auth`

---

## 1. POST `/api/v1/auth/login`
Authenticates a user and establishes their session.

- **Access Level**: Public (No authentication required)
- **Rate Limit**: 10 attempts per minute per IP

### Request Body:
```json
{
  "email": "tariq.mehmood@unismart.edu",
  "password": "SecurePassword123!"
}
```

### Success Response (HTTP 200 OK):
*Header*: `Set-Cookie: refreshToken=ey...; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth; Max-Age=604800`
```json
{
  "success": true,
  "requestId": "req_101",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "expiresIn": 900,
    "user": {
      "id": "1",
      "email": "tariq.mehmood@unismart.edu",
      "firstName": "Tariq",
      "lastName": "Mehmood",
      "role": "teacher",
      "departmentId": "2"
    }
  }
}
```

---

## 2. POST `/api/v1/auth/refresh`
Silently rotates and issues a new access token using the HTTP-only refresh cookie.

- **Access Level**: Public (Valid `refreshToken` cookie required)

### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_102",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsIn...",
    "expiresIn": 900
  }
}
```

---

## 3. POST `/api/v1/auth/logout`
Terminates the user session and clears the refresh cookie.

- **Access Level**: Authenticated User

### Success Response (HTTP 200 OK):
*Header*: `Set-Cookie: refreshToken=; Max-Age=0; Path=/api/v1/auth`
```json
{
  "success": true,
  "requestId": "req_103",
  "data": {
    "message": "User successfully logged out."
  }
}
```

---

## 4. GET `/api/v1/auth/me`
Fetches the current authenticated user profile and active permissions.

- **Access Level**: Authenticated User (`Bearer <JWT>`)

### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_104",
  "data": {
    "id": "1",
    "email": "tariq.mehmood@unismart.edu",
    "firstName": "Tariq",
    "lastName": "Mehmood",
    "role": "teacher",
    "permissions": [
      "attendance:create",
      "attendance:read",
      "assessments:create",
      "questions:generate",
      "grades:edit"
    ]
  }
}
```
