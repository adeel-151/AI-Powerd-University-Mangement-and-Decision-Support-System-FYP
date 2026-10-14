# Task Board & Git Workflow Guidelines

## 1. Git Branching Strategy (GitHub Flow)
- **`main`**: Production-ready, stable codebase. Direct commits prohibited.
- **`develop`**: Integration branch for active sprint features.
- **`feature/[domain]-[short-desc]`**: Individual feature branches (e.g., `feature/attendance-rollcall`, `feature/timetable-clash-detector`).
- **`fix/[issue-number]-[desc]`**: Bug fixes (e.g., `fix/104-refresh-token-cookie`).

---

## 2. Commit Message Conventions (Conventional Commits)
All commit messages must follow the standard: `type(scope): description`
- `feat(attendance)`: add composite unique constraint to prevent duplicate sessions
- `fix(auth)`: ensure refresh token cookie path is scoped to /api/v1/auth
- `docs(api)`: document OpenAPI 3.0 response envelope
- `test(security)`: add object-level authorization test for section grading
- `refactor(database)`: optimize pg connection pool idle timeout
