"""
Copilot Schemas
"""
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any


class CopilotChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000, description="User query or question")
    conversation_id: Optional[str] = Field(None, description="Optional ongoing conversation identifier")
    user_id: Optional[int] = Field(None, description="Requesting user ID")
    role: Optional[str] = Field("student", description="Role of the user (student, teacher, admin)")
    user_name: Optional[str] = Field(None, description="Display name of user")
    department_id: Optional[int] = Field(None, description="Department ID if applicable")
    tool_invoked: Optional[str] = Field(None, description="Name of backend internal tool invoked")
    context_data: Optional[Dict[str, Any]] = Field(None, description="Structured verified data from backend database")


class KnowledgeSource(BaseModel):
    doc: str
    section: str


class CopilotChatResponse(BaseModel):
    success: bool = True
    conversation_id: Optional[str] = None
    reply: str
    sources: List[KnowledgeSource] = []
    latency_ms: int = 0
