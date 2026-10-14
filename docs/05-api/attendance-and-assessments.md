# Attendance & Assessments API Endpoints

---

## 1. Attendance Endpoints (`/api/v1/attendance`)

### 1.1 POST `/api/v1/attendance/sessions`
Records section attendance roll call.
- **Access Level**: `teacher` (must be assigned instructor of the section), `department_admin`

#### Request Body:
```json
{
  "sectionId": "101",
  "sessionDate": "2026-10-15",
  "slotNumber": 2,
  "topicCovered": "Dijkstra Shortest Path Algorithm",
  "records": [
    { "studentId": "1", "status": "present" },
    { "studentId": "2", "status": "present" },
    { "studentId": "3", "status": "absent", "remarks": "Unexcused" },
    { "studentId": "4", "status": "late" }
  ]
}
```

#### Success Response (HTTP 201 Created):
```json
{
  "success": true,
  "requestId": "req_301",
  "data": {
    "sessionId": "452",
    "sectionId": "101",
    "totalMarked": 4,
    "presentCount": 3,
    "absentCount": 1,
    "lowAttendanceAlertsTriggered": 1
  }
}
```

### 1.2 GET `/api/v1/attendance/sections/:sectionId/summary`
Retrieves cumulative attendance percentage for all students in a section.

---

## 2. Assessments Endpoints (`/api/v1/assignments`, `/api/v1/submissions`)

### 2.1 POST `/api/v1/assignments`
Creates an assignment for a section.
- **Access Level**: `teacher`

### 2.2 POST `/api/v1/submissions`
Student uploads an assignment submission.
- **Access Level**: `student` (enrolled in the section)
- **Content-Type**: `multipart/form-data`
