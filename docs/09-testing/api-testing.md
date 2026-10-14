# API Testing & Postman Collection Guide

## 1. Automated Integration Testing with Supertest
Backend API endpoints are tested using Jest and Supertest against a live PostgreSQL test database:

```bash
# Execute full API integration test suite
cd backend
npm run test:api
```

---

## 2. Postman Collection Architecture
A comprehensive Postman environment and collection is maintained in `tests/fixtures/unismart_api.postman_collection.json`:

### Variables Defined:
- `{{baseUrl}}`: `http://localhost:5000/api/v1`
- `{{authToken}}`: Automatically populated by Login test script:
```javascript
// Postman Tests tab for /auth/login
if (pm.response.code === 200) {
    const json = pm.response.json();
    pm.environment.set("authToken", json.data.accessToken);
}
```

### Folder Test Suites:
1. `01-Auth`: Login, refresh, me, logout.
2. `02-Academic-Hierarchy`: Faculties, departments, programs, courses, sections.
3. `03-Attendance`: Session creation, duplicate check, student summary.
4. `04-Timetable`: Slot allocation, clash detection assertion.
5. `05-AI-Gateway`: Copilot query, question generation, complaint classification.
