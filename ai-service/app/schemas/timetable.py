"""
Timetable Assistant & Optimization Schemas
"""
from pydantic import BaseModel, Field
from typing import List, Optional


class TimetableSection(BaseModel):
    id: int
    name: str
    course_code: str
    course_name: str
    teacher_id: int
    teacher_name: str
    enrolled_count: int = Field(..., ge=1, description="Student enrollment count")
    required_sessions_per_week: int = Field(2, ge=1, le=5)


class TimetableRoom(BaseModel):
    id: int
    name: str
    capacity: int = Field(..., ge=1)
    building: Optional[str] = "Main Academic Complex"


class TimetableOptimizeRequest(BaseModel):
    session_id: Optional[int] = None
    department_id: Optional[int] = None
    sections: List[TimetableSection]
    rooms: List[TimetableRoom]
    available_days: List[str] = ["monday", "tuesday", "wednesday", "thursday", "friday"]
    time_slots: List[str] = [
        "08:30-10:00",
        "10:15-11:45",
        "12:00-13:30",
        "14:00-15:30",
        "15:45-17:15",
    ]


class TimetableSlotAssignment(BaseModel):
    section_id: int
    section_name: str
    course_code: str
    teacher_id: int
    teacher_name: str
    room_id: int
    room_name: str
    day_of_week: str
    start_time: str
    end_time: str


class TimetableConflict(BaseModel):
    type: str = Field(..., description="room_clash | teacher_clash | section_clash | capacity_deficit")
    description: str
    severity: str = "critical"


class TimetableOptimizeResponse(BaseModel):
    success: bool = True
    total_sections: int
    scheduled_slots_count: int
    unresolved_conflicts_count: int
    fitness_score: float = Field(..., ge=0.0, le=1.0, description="1.0 means 100% collision-free")
    assigned_slots: List[TimetableSlotAssignment]
    conflicts: List[TimetableConflict]
    optimization_summary: str
