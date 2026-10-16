"""
UniSmart AI - Bloom's Taxonomy Question Generator API Routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.questions import QuestionGenerateRequest, QuestionGenerateResponse
from app.services.question_service import QuestionService

router = APIRouter()


@router.post("/generate", response_model=QuestionGenerateResponse)
async def generate_questions(payload: QuestionGenerateRequest):
    """
    Generate rigorous assessment items aligned with Bloom's Revised Taxonomy.
    """
    try:
        response = await QuestionService.generate_questions(payload)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Question generation error: {str(e)}")
