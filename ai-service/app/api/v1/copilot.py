"""
UniSmart AI - Copilot API Routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.copilot import CopilotChatRequest, CopilotChatResponse
from app.services.copilot_service import CopilotService

router = APIRouter()


@router.post("/chat", response_model=CopilotChatResponse)
async def chat_with_copilot(payload: CopilotChatRequest):
    """
    Academic Copilot Chat endpoint with knowledge base grounding and RAG.
    """
    try:
        response = await CopilotService.chat(payload)
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Copilot inference error: {str(e)}")
