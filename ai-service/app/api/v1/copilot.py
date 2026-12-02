"""
UniSmart AI - Copilot API Routes
"""
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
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


@router.post("/chat/stream")
async def stream_copilot_chat(payload: CopilotChatRequest):
    """
    Server-Sent Events (SSE) progressive streaming Copilot endpoint.
    """
    return StreamingResponse(
        CopilotService.stream_chat(payload),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
