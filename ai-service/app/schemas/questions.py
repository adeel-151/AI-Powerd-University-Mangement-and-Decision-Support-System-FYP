"""
Bloom's Taxonomy Question Generator Schemas
"""
from pydantic import BaseModel, Field
from typing import List, Optional


class QuestionGenerateRequest(BaseModel):
    course_code: str = Field(..., description="Course code (e.g., CS-101)")
    topic: str = Field(..., min_length=2, max_length=255, description="Subject topic")
    bloom_level: str = Field("Understand", description="Bloom taxonomy level (Remember, Understand, Apply, Analyze, Evaluate, Create)")
    difficulty: str = Field("medium", description="Difficulty (easy, medium, hard)")
    count: int = Field(3, ge=1, le=10, description="Number of assessment questions to generate")


class QuestionItem(BaseModel):
    question_text: str
    bloom_level: str
    difficulty: str
    options: List[str]
    correct_answer: str
    explanation: str
    is_ai_generated: bool = True


class QuestionGenerateResponse(BaseModel):
    success: bool = True
    course_code: str
    topic: str
    bloom_level: str
    difficulty: str
    total_generated: int
    questions: List[QuestionItem]
