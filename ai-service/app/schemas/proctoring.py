"""
Exam Anti-Cheat & Real-Time Proctoring Schemas
"""
from pydantic import BaseModel, Field
from typing import List, Optional


class ProctoringLogEvent(BaseModel):
    timestamp_offset_seconds: int = Field(..., ge=0, description="Seconds into exam when event occurred")
    event_type: str = Field(
        ...,
        description="tab_switch | window_blur | copy_paste | multiple_faces | no_face | devtools_open",
    )
    details: Optional[str] = None
    duration_seconds: Optional[int] = 0


class ProctoringAnalysisRequest(BaseModel):
    exam_id: int
    student_id: int
    exam_duration_minutes: int = Field(60, ge=1)
    events: List[ProctoringLogEvent]


class ProctoringViolation(BaseModel):
    category: str
    severity: str = Field(..., description="low | medium | high | severe")
    occurrences: int
    points_deducted: float
    description: str


class ProctoringAnalysisResponse(BaseModel):
    success: bool = True
    exam_id: int
    student_id: int
    integrity_score: float = Field(..., ge=0.0, le=100.0, description="100.0 is perfect clean exam")
    cheat_probability: float = Field(..., ge=0.0, le=1.0, description="Estimated probability of malpractice")
    risk_level: str = Field(..., description="clean | low_suspicion | suspicious | high_risk | disqualified")
    total_violations_count: int
    violations: List[ProctoringViolation]
    audit_verdict: str
    requires_human_proctor_review: bool
