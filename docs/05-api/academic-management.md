# Academic Management Endpoints

Endpoints for managing Faculties, Departments, Programs, Academic Sessions, Courses, Sections, and Physical Rooms.

---

## 1. Courses Endpoints (`/api/v1/courses`)

### 1.1 GET `/api/v1/courses`
Lists all courses in the catalog.
- **Access Level**: All authenticated users.

### 1.2 POST `/api/v1/courses`
Creates a new course in the curriculum.
- **Access Level**: `department_admin`, `super_admin`

#### Request Body:
```json
{
  "courseCode": "CS-301",
  "title": "Design & Analysis of Algorithms",
  "creditHours": 3,
  "lectureHours": 3,
  "labHours": 0,
  "departmentId": "2",
  "description": "Fundamental algorithm design paradigms, divide and conquer, dynamic programming."
}
```

---

## 2. Sections Endpoints (`/api/v1/sections`)

### 2.1 POST `/api/v1/sections`
Instantiates a course section for an academic session and assigns an instructor.
- **Access Level**: `department_admin`

#### Request Body:
```json
{
  "sectionName": "Section A",
  "courseId": "14",
  "sessionId": "3",
  "teacherId": "5",
  "maxCapacity": 50
}
```

---

## 3. Rooms Endpoints (`/api/v1/rooms`)

### 3.1 GET `/api/v1/rooms`
Lists physical campus rooms and their designated capacity.
- **Access Level**: Authenticated users.
