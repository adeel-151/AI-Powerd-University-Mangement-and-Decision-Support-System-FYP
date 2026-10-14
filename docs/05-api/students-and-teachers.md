# Students & Teachers API Endpoints

---

## 1. Students Endpoints (`/api/v1/students`)

### 1.1 GET `/api/v1/students`
Retrieves a paginated list of students.
- **Access Level**: `department_admin`, `super_admin`, `teacher`
- **Query Params**: `page=1`, `limit=20`, `programId=1`, `search=F22`

#### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_201",
  "data": [
    {
      "id": "1",
      "userId": "10",
      "rollNumber": "BSCS-F22-042",
      "fullName": "Ahmed Khan",
      "email": "ahmed.khan@unismart.edu",
      "programName": "BS Computer Science",
      "currentSemester": 5,
      "cgpa": 3.42
    }
  ],
  "meta": { "page": 1, "limit": 20, "totalCount": 180 }
}
```

### 1.2 GET `/api/v1/students/:id/profile`
Fetches a detailed student profile including academic record and enrolled sections.
- **Access Level**: Student themselves, or authorized staff.

---

## 2. Teachers Endpoints (`/api/v1/teachers`)

### 2.1 GET `/api/v1/teachers`
Retrieves faculty roster.
- **Access Level**: `department_admin`, `super_admin`

### 2.2 GET `/api/v1/teachers/:id/assigned-sections`
Fetches all course sections assigned to an instructor for the active semester session.
- **Access Level**: Teacher themselves, or `department_admin`.

#### Success Response (HTTP 200 OK):
```json
{
  "success": true,
  "requestId": "req_202",
  "data": [
    {
      "sectionId": "101",
      "sectionName": "CS-101 Section A",
      "courseCode": "CS-101",
      "courseTitle": "Programming Fundamentals",
      "creditHours": 4,
      "enrolledStudentCount": 48
    }
  ]
}
```
