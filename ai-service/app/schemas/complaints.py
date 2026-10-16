"""
Complaint & Grievance NLP Triage Schemas
"""
from pydantic import BaseModel, Field
from typing import Optional


class ComplaintTriageRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=255, description="Complaint title or summary")
    description: str = Field(..., min_length=5, description="Full detailed complaint body")


class ComplaintTriageResponse(BaseModel):
    success: bool = True
    predicted_category: str
    urgency_score: float = Field(..., ge=0.0, le=1.0)
    priority: str
    sentiment: str
    routing_recommendation: str
    actionable_summary: str
