"""
Student Early Warning & Academic Risk Schemas
"""
from pydantic import BaseModel, Field
from typing import List, Optional


class RiskPredictRequest(BaseModel):
    student_id: int = Field(..., description="Student ID")
    attendance_percentage: float = Field(..., ge=0.0, le=100.0, description="Overall attendance percentage")
    current_cgpa: float = Field(..., ge=0.0, le=4.0, description="Current CGPA on 4.00 scale")
    failed_courses_count: int = Field(0, ge=0, description="Count of currently failed or probation courses")
    late_submissions_count: int = Field(0, ge=0, description="Count of overdue assignments")


class RiskPredictResponse(BaseModel):
    success: bool = True
    student_id: int
    risk_score: float = Field(..., ge=0.0, le=1.0, description="Calculated risk index between 0.0 and 1.0")
    risk_level: str = Field(..., description="low, medium, high, or critical")
    contributing_factors: List[str]
    recommended_actions: List[str]
    confidence_interval: float = 0.95
