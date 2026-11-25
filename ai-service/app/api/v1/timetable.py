"""
Timetable Assistant & Optimization Router
"""
from fastapi import APIRouter
from app.schemas.timetable import TimetableOptimizeRequest, TimetableOptimizeResponse
from app.services.timetable_service import TimetableService

router = APIRouter()


@router.post("/optimize", response_model=TimetableOptimizeResponse)
async def optimize_timetable(request: TimetableOptimizeRequest):
    """
    Generate an optimal, collision-free timetable allocation across sections, rooms, and teachers.
    Applies constraint-satisfaction solving to prevent room collisions, teacher overlaps, and section conflicts.
    """
    return TimetableService.optimize(request)
