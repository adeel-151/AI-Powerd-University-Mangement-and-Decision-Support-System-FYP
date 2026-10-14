# Notifications & Analytics API Endpoints

---

## 1. Notifications Endpoints (`/api/v1/notifications`)

### 1.1 GET `/api/v1/notifications`
Retrieves paginated notifications for the logged-in user.
- **Access Level**: All authenticated users.
- **Query Params**: `unreadOnly=true`, `page=1`, `limit=20`

### 1.2 PATCH `/api/v1/notifications/:id/read`
Marks a specific notification as read.
- **Access Level**: Recipient user.

### 1.3 POST `/api/v1/announcements`
Broadcasts an announcement to the campus, department, or section.
- **Access Level**: `department_admin`, `super_admin`, `teacher`

---

## 2. Analytics & Decision Support Endpoints (`/api/v1/analytics`)

### 2.1 GET `/api/v1/analytics/department-overview`
Provides high-level departmental KPIs for the HOD dashboard.
- **Access Level**: `department_admin`, `super_admin`

#### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_501",
  "data": {
    "totalEnrolledStudents": 640,
    "activeFaculty": 28,
    "activeSections": 34,
    "averageAttendanceRate": 84.6,
    "atRiskStudentsCount": 23,
    "unresolvedComplaints": 4,
    "attendanceDistribution": {
      "above90": 340,
      "between75and90": 277,
      "below75": 23
    }
  }
}
```

### 2.2 GET `/api/v1/analytics/at-risk-students`
Lists students flagged with composite risk scores (< 75% attendance or consecutive failing scores).
- **Access Level**: `department_admin`
