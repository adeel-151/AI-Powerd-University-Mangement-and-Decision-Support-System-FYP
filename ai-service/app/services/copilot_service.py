"""
UniSmart AI - Academic Copilot Service
Vector-Indexed Grounding, Semantic RAG Knowledge Base, and LLM Synthesis
"""
import time
import httpx
from typing import Dict, Any, List
from app.core.config import settings
from app.schemas.copilot import CopilotChatRequest, CopilotChatResponse, KnowledgeSource
from app.services.vector_store import vector_store


class CopilotService:
    @staticmethod
    async def chat(request: CopilotChatRequest) -> CopilotChatResponse:
        start_time = time.time()
        query = request.message.strip()

        # 1. Semantic Vector Similarity Search over Institutional Regulations
        user_role = getattr(request, 'role', 'student') or 'student'
        search_results = vector_store.search(
            query=query,
            top_k=3,
            role=user_role,
            min_score=0.06,
        )

        matched_sources: List[KnowledgeSource] = []
        context_chunks: List[str] = []

        for res in search_results:
            matched_sources.append(
                KnowledgeSource(
                    doc=res["doc"],
                    section=res["section"],
                )
            )
            context_chunks.append(
                f"[{res['doc']} - {res['section']} (Relevance: {res['score']})]:\n{res['content']}"
            )

        # 2. Attempt LLM Generation if a real API Key is configured
        has_real_key = bool(
            settings.LLM_API_KEY
            and not settings.LLM_API_KEY.startswith("your-")
            and len(settings.LLM_API_KEY) > 10
        )
        if has_real_key and context_chunks:
            try:
                system_prompt = (
                    "You are UniSmart AI Academic Copilot, the official AI advisor for university students, faculty, and administration.\n"
                    "Provide grounded, accurate, empathetic, and professional answers strictly based on the following official regulations.\n"
                    "If information is unavailable in the retrieved context, explicitly inform the user to consult the Registrar or Department Coordinator.\n\n"
                    "Official University Context:\n" + "\n\n".join(context_chunks)
                )

                async with httpx.AsyncClient(timeout=settings.REQUEST_TIMEOUT_SECONDS) as client:
                    resp = await client.post(
                        "https://api.openai.com/v1/chat/completions",
                        headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                        json={
                            "model": settings.LLM_MODEL,
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": query},
                            ],
                            "temperature": 0.2,  # Low temperature for strict factual grounding
                        },
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        reply = data["choices"][0]["message"]["content"]
                        latency_ms = int((time.time() - start_time) * 1000)
                        return CopilotChatResponse(
                            success=True,
                            conversation_id=request.conversation_id,
                            reply=reply,
                            sources=matched_sources,
                            latency_ms=latency_ms,
                        )
            except Exception:
                pass  # Graceful fallback to deterministic grounded synthesis

        # 3. Grounded Deterministic RAG Synthesis (Offline & Defense Mode)
        if search_results:
            top_hit = search_results[0]
            other_hits = search_results[1:] if len(search_results) > 1 else []

            reply_paragraphs = [
                f"### 📋 Institutional Regulation: {top_hit['section']}",
                f"**Source**: *{top_hit['doc']}*",
                "",
                top_hit["content"],
            ]

            if other_hits:
                reply_paragraphs.append("")
                reply_paragraphs.append("### 🔗 Related University Provisions:")
                for other in other_hits:
                    reply_paragraphs.append(
                        f"- **{other['section']}** (*{other['doc']}*): {other['content']}"
                    )

            reply_paragraphs.extend([
                "",
                "> **💡 Academic Advisory**: All policy interpretations are advisory. Please consult your "
                "assigned Academic Advisor, Department Head, or the Controller of Examinations for formal dispensations."
            ])

            reply = "\n".join(reply_paragraphs)
        else:
            # Fallback when no policy matches threshold
            matched_sources.append(
                KnowledgeSource(
                    doc="UniSmart Institutional Helpdesk & Regulations Desk",
                    section="Student Advisory & Information Services",
                )
            )
            reply = (
                "Hello! I am your **UniSmart Academic Copilot & Decision Assistant**.\n\n"
                "I am grounded in university academic regulations, HEC grading standards, course prerequisite catalogs, "
                "attendance requirements (75% statutory rule), online anti-cheat protocols, fee payment schedules, and "
                "grievance SLAs.\n\n"
                "I could not identify a specific policy matching your exact wording. Please feel free to rephrase your query "
                "or ask about:\n"
                "- **Attendance Rules** (75% minimum requirement & exam eligibility)\n"
                "- **CGPA & Grading** (Probation thresholds & Dean's Honor List)\n"
                "- **Timetable Conflicts** (Scheduling constraints & lab allocation)\n"
                "- **Fee Challans** (Due dates, 1Link banking & financial holds)\n"
                "- **Student Grievances** (SLA turnaround & harassment inquiry SOPs)"
            )

        latency_ms = int((time.time() - start_time) * 1000)
        return CopilotChatResponse(
            success=True,
            conversation_id=request.conversation_id,
            reply=reply,
            sources=matched_sources,
            latency_ms=latency_ms,
        )
