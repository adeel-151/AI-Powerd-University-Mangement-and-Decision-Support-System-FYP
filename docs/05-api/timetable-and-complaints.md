# Timetable & Complaints API Endpoints

---

## 1. Timetable Endpoints (`/api/v1/timetable`)

### 1.1 GET `/api/v1/timetable/my-schedule`
Fetches personalized weekly lecture timetable for the logged-in student or teacher.
- **Access Level**: All authenticated users.

### 1.2 POST `/api/v1/timetable/slots`
Creates a scheduled lecture slot with automatic conflict verification.
- **Access Level**: `department_admin`

#### Request Body:
```json
{
  "sectionId": "101",
  "roomId": "12",
  "dayOfWeek": "monday",
  "startTime": "09:00:00",
  "endTime": "10:30:00"
}
```

#### Collision Error Response (HTTP 422 Unprocessable Entity):
```json
{
  "success": false,
  "requestId": "req_401",
  "error": {
    "code": "TIMETABLE_ROOM_CONFLICT",
    "message": "Room 'Lab 301' is already booked on Monday 09:00 - 10:30 for Section 'CS-201 Section B'.",
    "details": {
      "conflictingSectionId": "105",
      "roomId": "12",
      "slot": "09:00:00 - 10:30:00"
    }
  }
}
```

---

## 2. Complaints Endpoints (`/api/v1/complaints`)

### 2.1 POST `/api/v1/complaints`
Student submits an institutional grievance.
- **Access Level**: `student`

#### Request Body:
```json
{
  "title": "Broken projector in Lab 204",
  "category": "infrastructure",
  "severity": "medium",
  "description": "The overhead HDMI projector flickers continuously and turns off during Computer Networks lab sessions."
}
```

### 2.2 PATCH `/api/v1/complaints/:id/status`
Department administrator updates grievance state and adds resolution notes.
- **Access Level**: `department_admin`
