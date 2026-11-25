"""
Exam Anti-Cheat & Real-Time Proctoring Anomaly Detector Router
"""
from fastapi import APIRouter
from app.schemas.proctoring import ProctoringAnalysisRequest, ProctoringAnalysisResponse
from app.services.proctoring_service import ProctoringService

router = APIRouter()


@router.post("/analyze", response_model=ProctoringAnalysisResponse)
async def analyze_proctoring_telemetry(request: ProctoringAnalysisRequest):
    """
    Analyze student examination proctoring telemetry (tab switches, focus duration, face detection, copy attempts).
    Returns calculated integrity score (0-100), cheat probability, risk tier, and audit verdict.
    """
    return ProctoringService.analyze(request)
