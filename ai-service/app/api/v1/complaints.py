"""
UniSmart AI - Student Grievance NLP Triage API Routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.complaints import ComplaintTriageRequest, ComplaintTriageResponse
from app.services.complaint_service import ComplaintService

router = APIRouter()


@router.post("/triage", response_model=ComplaintTriageResponse)
async def triage_complaint(payload: ComplaintTriageRequest):
    """
    Classify student grievance urgency, sentiment, category, and administrative routing recommendation.
    """
    try:
        response = await ComplaintService.triage(payload)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Complaint triage error: {str(e)}")
