# Frontend Architecture

## 1. Overview
The **UniSmart AI** frontend is engineered as a modern, high-performance Single Page Application (SPA) leveraging **React 19**, **Vite**, **Tailwind CSS v4**, and **shadcn/ui** (built on accessible Radix UI primitives). It emphasizes modularity, predictable state management, and strict role separation.

---

## 2. Directory & Component Organization

```
frontend/src/
|-- main.jsx              # Application bootstrap & DOM mounting
|-- App.jsx               # Root component wrapping global providers
|-- app/
|   |-- providers.jsx     # QueryClientProvider, BrowserRouter, ThemeProvider
|   |-- query-client.js   # TanStack Query client with caching & retry rules
|   `-- error-boundary.jsx# Global react error boundary catching runtime exceptions
|-- routes/
|   |-- index.jsx         # Declarative routing map
|   |-- protected-route.jsx # JWT session verification wrapper
|   `-- role-route.jsx    # RBAC role gate (Student, Teacher, Admin, Super Admin)
|-- layouts/              # Structural shells: Sidebar, TopBar, Breadcrumbs
|   |-- auth-layout.jsx
|   |-- student-layout.jsx
|   |-- teacher-layout.jsx
|   |-- department-admin-layout.jsx
|   `-- super-admin-layout.jsx
|-- pages/                # High-level page views by role
|-- features/             # Feature-centric modules (Auth, Attendance, Copilot, etc.)
|   |-- [feature-name]/
|       |-- components/   # Feature-specific presentation widgets
|       |-- hooks/        # Custom React hooks (useAttendance, useCopilot)
|       `-- services/     # API request invocations
|-- components/
|   |-- ui/               # Reusable atomic design elements (Button, Dialog, Table)
|   `-- common/           # Shared page headers, data tables, empty states
`-- services/
    |-- api-client.js     # Centralized Axios instance with auth interceptors
    `-- websocket-client.js # WebSocket event subscriber with automatic reconnect
```

---

## 3. State Management Strategy

### 3.1 Server State (TanStack Query)
Server data (courses, attendance rosters, grades, timetables) is managed exclusively via **TanStack Query (React Query)**:
- Automatic background revalidation and cache deduplication.
- Default `staleTime: 5 minutes` and `gcTime: 10 minutes`.
- Optimistic updates for high-frequency actions (e.g., student attendance toggles).

### 3.2 Client State (Zustand)
Lightweight client-only state is managed via **Zustand stores**:
- `auth-store.js`: Current active user profile, decoded role, and authentication status.
- `ui-store.js`: Sidebar collapsed/expanded state, active modal dialogs, and toast queues.

---

## 4. Centralized API Client & Token Interceptors
All network requests funnel through `services/api-client.js`:
1. **Request Interceptor**: Automatically attaches `Authorization: Bearer <token>` from memory.
2. **Response Interceptor**: Intercepts HTTP 401 Unauthorized responses. If an access token expires, it silently pauses queued requests, invokes `/api/v1/auth/refresh` using the HTTP-only cookie, updates the access token, and retries the original request transparently without interrupting the user.
3. **Standardized Error Handling**: Normalizes server error envelopes into actionable UI toast notifications.
