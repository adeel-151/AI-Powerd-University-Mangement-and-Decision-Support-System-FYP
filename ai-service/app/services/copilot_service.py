"""
UniSmart AI - Academic Copilot Service
Grounding, RAG Knowledge Base, and LLM Synthesis
"""
import time
import httpx
from typing import Dict, Any, List
from app.core.config import settings
from app.schemas.copilot import CopilotChatRequest, CopilotChatResponse, KnowledgeSource

# Institutional Knowledge Base Corpus
KNOWLEDGE_BASE = [
    {
        "keywords": ["attendance", "present", "absent", "shortage", "eligibility", "75", "exam"],
        "doc": "University Academic Regulations Handbook (Section 4.2)",
        "section": "Attendance Requirements & Examination Eligibility",
        "content": (
            "According to statutory academic rules, a minimum of 75% attendance in both lectures and practical labs "
            "is strictly mandatory to qualify for final examinations. Students with attendance between 65% and 74% "
            "require formal Dean approval with certified medical justification. Below 65%, students are strictly "
            "barred and must repeat the course during summer or subsequent semesters."
        ),
    },
    {
        "keywords": ["gpa", "cgpa", "grade", "grading", "marks", "scale", "f", "probation"],
        "doc": "Examination & Grading Policy Manual",
        "section": "Academic Standing, Grading Scale & Academic Probation",
        "content": (
            "UniSmart University evaluates academic performance on a 4.00 Cumulative Grade Point Average (CGPA) scale. "
            "An undergraduate student must maintain a minimum CGPA of 2.00 (2.50 for Graduate programs). Students falling "
            "below 2.00 are placed on Academic Probation 1. Failure to raise CGPA above 2.00 after two consecutive probations "
            "leads to academic dismissal or program transfer."
        ),
    },
    {
        "keywords": ["fee", "challan", "dues", "scholarship", "financial", "installment", "hbl", "bank"],
        "doc": "Treasurer & Finance Directorate Circular",
        "section": "Fee Payment Deadlines & Installment Schemes",
        "content": (
            "University semester fee challans are downloadable directly from the Student Portal. Payments can be submitted "
            "at any 1Link enabled branch or online banking. A grace period of 10 calendar days is provided after semester start, "
            "after which a fine of PKR 200/day applies. Needy and merit scholarship applications open during the first 3 weeks of each semester."
        ),
    },
    {
        "keywords": ["complaint", "grievance", "harassment", "dispute", "ticket", "appeal", "unfair"],
        "doc": "Institutional Ombudsman & Grievance Redressal SOP",
        "section": "Student Rights, Whistleblower Protection & SLA",
        "content": (
            "Students may submit complaints via the Student Grievance Portal. Harassment and safety complaints are categorized "
            "as High-Priority with mandatory inquiry committee constitution within 48 hours. Academic grading appeals must be "
            "filed within 7 working days of grade notification accompanied by the requisite rechecking fee."
        ),
    },
    {
        "keywords": ["course", "register", "prerequisite", "drop", "add", "credit", "elective"],
        "doc": "Registrar Office Course Registration Guidelines",
        "section": "Add/Drop Window & Maximum Credit Limits",
        "content": (
            "Undergraduate students in regular standing may enroll for 15 to 18 credit hours per semester. Students with CGPA >= 3.50 "
            "may request overload up to 21 credit hours with HOD approval. The Add/Drop period concludes at the end of the second "
            "academic week. Prerequisites must be successfully cleared with at least a 'D' grade prior to enrolling in advanced modules."
        ),
    },
]


class CopilotService:
    @staticmethod
    async def chat(request: CopilotChatRequest) -> CopilotChatResponse:
        start_time = time.time()
        query = request.message.strip().lower()

        matched_sources: List[KnowledgeSource] = []
        relevant_context = []

        for entry in KNOWLEDGE_BASE:
            if any(kw in query for kw in entry["keywords"]):
                matched_sources.append(KnowledgeSource(doc=entry["doc"], section=entry["section"]))
                relevant_context.append(f"[{entry['doc']} - {entry['section']}]:\n{entry['content']}")

        # Fallback knowledge match if no direct keyword matched
        if not relevant_context:
            matched_sources.append(
                KnowledgeSource(
                    doc="UniSmart AI Institutional Knowledge Base",
                    section="General University Operations & Student Services",
                )
            )

        # 1. Attempt LLM invocation if API key is provided
        if settings.LLM_API_KEY:
            try:
                system_prompt = (
                    "You are UniSmart AI Academic Copilot, the official AI advisor for university students, faculty, and administration. "
                    "Provide grounded, accurate, empathetic, and professional answers based on official university regulations. "
                    "Always mention relevant policies when available.\n\n"
                    f"Official University Context:\n" + "\n\n".join(relevant_context)
                )

                async with httpx.AsyncClient(timeout=settings.REQUEST_TIMEOUT_SECONDS) as client:
                    resp = await client.post(
                        "https://api.openai.com/v1/chat/completions",
                        headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                        json={
                            "model": settings.LLM_MODEL,
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": request.message},
                            ],
                            "temperature": 0.3,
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
                pass  # Graceful fallback to grounded heuristic synthesis

        # 2. Grounded Intelligent Synthesis
        if relevant_context:
            context_body = relevant_context[0].split(':\n')[1] if ':\n' in relevant_context[0] else relevant_context[0]
            reply = (
                f"Based on institutional university regulations:\n\n"
                f"{context_body}\n\n"
                f"💡 Advice for your academic workflow: Please consult your academic advisor or departmental coordinator "
                f"if you require formal dispensation under special circumstances."
            )
        else:
            reply = (
                f"Hello! I am your UniSmart AI University Academic Copilot. "
                f"I can help you with attendance regulations, grading scales, CGPA probation rules, "
                f"fee payment deadlines, exam admit cards, and grievance redressing. "
                f"How may I assist your university journey today?"
            )

        latency_ms = int((time.time() - start_time) * 1000)
        return CopilotChatResponse(
            success=True,
            conversation_id=request.conversation_id,
            reply=reply,
            sources=matched_sources,
            latency_ms=latency_ms,
        )
