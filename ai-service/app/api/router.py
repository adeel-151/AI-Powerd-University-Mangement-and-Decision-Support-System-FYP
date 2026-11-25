"""
UniSmart AI Service - API Router
"""
from fastapi import APIRouter
from app.api.v1 import copilot, questions, complaints, risk, timetable, proctoring

api_router = APIRouter()


@api_router.get("/health")
async def api_health():
    """API v1 health check."""
    return {
        "success": True,
        "message": "AI Service API v1 is operational",
        "version": "v1",
    }


# Mount AI endpoint routers
api_router.include_router(copilot.router, prefix="/copilot", tags=["Copilot"])
api_router.include_router(questions.router, prefix="/questions", tags=["Bloom Question Generation"])
api_router.include_router(complaints.router, prefix="/complaints", tags=["Complaint NLP Triage"])
api_router.include_router(risk.router, prefix="/risk", tags=["Student Risk Intelligence"])
api_router.include_router(timetable.router, prefix="/timetable", tags=["AI Timetable Optimization"])
api_router.include_router(proctoring.router, prefix="/proctoring", tags=["Exam Anti-Cheat Proctoring"])
