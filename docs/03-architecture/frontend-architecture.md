# Frontend Architecture

## 1. Overview
The **UniSmart AI** frontend is built as a modular Single Page Application (SPA) with **React 19**, **Vite 8**, **Tailwind CSS v4**, **Radix UI primitives**, **Recharts v2**, **TanStack Query v5**, and **Zustand v5**, styled under the **Sovereign Oxford & Burnished Teal** visual system (`styles/index.css`) with Light and Dark themes plus PWA support (`public/manifest.json`, `public/sw.js`).

---

## 2. Implemented Directory & Component Organization

```
frontend/src/
├── main.jsx                              # Application bootstrap & PWA service worker registration
├── App.jsx                               # Global ErrorBoundary + AppRoutes + Providers
├── app/providers.jsx                     # QueryClientProvider, BrowserRouter, Toaster (Sonner)
├── routes/
│   ├── app-routes.jsx                    # Role-scoped React.lazy routes + DashboardSkeleton Suspense fallback
│   └── protected-route.jsx               # Authenticated JWT & RBAC role gate
├── layouts/
│   └── dashboard-layout.jsx              # Shared Sidebar, Breadcrumbs, Command Palette (Ctrl+K), Hotkeys (?), Live Sync pill, Notifications, Announcements & AiCopilotWidget
├── pages/
│   ├── auth/                             # login-page.jsx (1-click demo profiles, 2FA OTP, forgot/reset password)
│   ├── super-admin/                      # 11 pages: admin-dashboard, students, student-detail, teachers, academics, timetable, exams, ai-analytics, users, system-page, audit-logs
│   ├── dept-admin/                       # 9 pages: dept-admin-dashboard, dept-courses, dept-sections, dept-faculty, dept-faculty-details, dept-students, dept-timetable, dept-exams, dept-complaints
│   ├── teacher/                          # 6 pages: teacher-dashboard, classes, attendance, assessments, questions, announcements
│   ├── student/                          # 9 pages: student-dashboard, courses, timetable, attendance, assessments, results, fees, complaints, notifications
│   └── common/                           # profile-settings-page.jsx, exam-proctoring-page.jsx
├── features/
│   └── timetable/timetable-collision-studio.jsx # Shared 2D spatial collision matrix, Day Cards, Audit Table, AI CSP solver, Printable datesheet
├── components/
│   ├── ai/AiCopilotWidget.jsx            # Floating SSE-streaming copilot widget with page-aware chips & 👍/👎 feedback
│   ├── common/                           # brand-logo, command-palette, confirm-dialog, copy-id-badge, data-table-pro, error-boundary, hotkeys-modal, notifications-popover, announcements-modal, skeleton-loaders
│   ├── navigation/breadcrumbs.jsx        # Dynamic breadcrumbs & route titles
│   └── student/                          # admit-card-modal, fee-challan-modal, student-id-card-modal
├── hooks/
│   ├── use-websocket.js                  # First-frame WS JWT auth, RBAC topic subscriptions, React Query sync
│   └── use-unsaved-changes.js            # Navigation guard for unsaved edits
├── lib/
│   ├── api.js                            # Axios instance + Authorization header + silent refresh interceptor
│   ├── query-keys.js                     # Canonical QUERY_KEYS shared across views & WebSocket handler
│   ├── chart-theme.js                    # Sovereign Oxford Recharts palette & tooltip styles
│   ├── copilot.js, export-table.js, print-document.js, utils.js
├── store/
│   ├── auth.store.js                     # User identity, access token memory state, 2FA login verification
│   ├── realtime.store.js                 # Live WS connection status, live proctoring alerts, live system metrics
│   └── theme.store.js                    # Light / Dark mode toggle & persistence
└── styles/index.css                      # Canonical CSS design tokens, .bento-card, .btn-*, .badge-*, .modal-surface, .input-pro
```

---

## 3. State Management, Real-Time Sync & Streaming
1. **Server State (TanStack Query v5 + `QUERY_KEYS`)**: All REST queries reference canonical keys in `lib/query-keys.js` (`NOTIFICATIONS_USER`, `ANNOUNCEMENTS_LIST`, `DEPT_COMPLAINTS_LIST`, `SYSTEM_METRICS`, `SYSTEM_JOBS`, `SYSTEM_BACKUPS`, etc.).
2. **Event-Driven WebSocket Synchronization (`hooks/use-websocket.js`)**:
   - Connects cleanly to `/ws` without query tokens and sends `{ type: 'auth', token }` as its first frame.
   - Subscribes Admins/Teachers to authorized topic channels (`proctoring`, `system:metrics`, `system:jobs`), optimistically updates notification/announcement caches, invalidates affected domain queries on `complaint_updated`, `attendance_updated`, `timetable_updated`, `settings_updated`, `feature_flag_updated`, `job_update`, and suspends aggressive polling when `isWsConnected` is healthy.
3. **SSE Streaming Copilot (`components/ai/AiCopilotWidget.jsx`)**: Consumes `POST /api/v1/ai/chat/stream` via `fetch` `ReadableStream` SSE parsing (`status`, `sources`, `delta`, `done`) with automatic fallback to `POST /api/v1/ai/chat`.
