"""
UniSmart AI Service - API Router
"""
from fastapi import APIRouter

api_router = APIRouter()


@api_router.get("/health")
async def api_health():
    """API v1 health check."""
    return {
        "success": True,
        "message": "AI Service API v1 is operational",
        "version": "v1",
    }


# TODO: Mount AI endpoint routers as they are implemented
# from app.api.v1 import copilot, question_generator, complaint_classifier
# from app.api.v1 import attendance_risk, performance_insights, timetable_assistant
# api_router.include_router(copilot.router, prefix="/copilot", tags=["Copilot"])
# api_router.include_router(question_generator.router, prefix="/questions", tags=["Question Generation"])
# api_router.include_router(complaint_classifier.router, prefix="/complaints", tags=["Complaint Classification"])
# api_router.include_router(attendance_risk.router, prefix="/risk", tags=["Attendance Risk"])
# api_router.include_router(performance_insights.router, prefix="/insights", tags=["Performance Insights"])
# api_router.include_router(timetable_assistant.router, prefix="/timetable", tags=["Timetable Assistant"])
