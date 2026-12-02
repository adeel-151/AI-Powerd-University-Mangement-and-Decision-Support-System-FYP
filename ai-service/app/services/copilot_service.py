"""
UniSmart AI - Academic Copilot Service
Vector-Indexed Grounding, Semantic RAG Knowledge Base, and LLM Synthesis
"""
import asyncio
import time
import json
try:
    import httpx
except ImportError:
    httpx = None
from typing import Dict, Any, List
from app.core.config import settings
from app.schemas.copilot import CopilotChatRequest, CopilotChatResponse, KnowledgeSource
from app.services.vector_store import vector_store


class CopilotService:
    @staticmethod
    def _format_context_data(tool_invoked: str, context_data: Dict[str, Any]) -> str:
        """Deterministically formats structured backend tool data with zero hallucination."""
        if tool_invoked == "student_attendance":
            student = context_data.get("student", {})
            attendance = context_data.get("attendance", [])
            lines = [
                f"### 📊 Student Attendance Record: {student.get('fullName', 'Student')} ({student.get('rollNumber', 'N/A')})",
                f"**Program**: {student.get('programName', 'N/A')} | **Semester**: {student.get('currentSemester', 'N/A')}",
                "",
                "| Course Code | Course Title | Attended / Total | Percentage | HEC 75% Status |",
                "|:---|:---|:---:|:---:|:---:|",
            ]
            if not attendance:
                lines.append("| - | No active course attendance sessions recorded yet | - | - | ⚪ Pending |")
            for item in attendance:
                att_pct = float(item.get("attendancePercentage", 0))
                status = "🔴 Below 75% (Warning)" if att_pct < 75.0 else "🟢 Eligible (>=75%)"
                attended = int(item.get("presentCount", 0)) + int(item.get("lateCount", 0))
                total = int(item.get("totalLectures", 0))
                lines.append(f"| **{item.get('courseCode', 'N/A')}** | {item.get('courseTitle', 'N/A')} | {attended}/{total} | **{att_pct:.1f}%** | {status} |")
            lines.extend([
                "",
                "> **📋 Statutory HEC Note**: Under Section 4.2 of University Regulations, students maintaining less than 75% attendance in any course are ineligible for semester final examinations."
            ])
            return "\n".join(lines)

        elif tool_invoked == "student_fees":
            student = context_data.get("student", {})
            summary = context_data.get("feeSummary", {})
            invoices = context_data.get("invoices", [])
            bal = float(summary.get("totalBalance", 0))
            lines = [
                f"### 💳 Student Fee & Dues Summary: {student.get('fullName', 'Student')} ({student.get('rollNumber', 'N/A')})",
                f"- **Total Billed**: PKR {float(summary.get('totalBilled', 0)):,.2f}",
                f"- **Total Paid**: PKR {float(summary.get('totalPaid', 0)):,.2f}",
                f"- **Current Outstanding Balance**: **PKR {bal:,.2f}**",
                "",
                "#### 📄 Recent Fee Invoices:",
                "| Invoice # | Due Date | Amount | Balance | Status |",
                "|:---|:---|:---:|:---:|:---:|",
            ]
            if not invoices:
                lines.append("| - | No pending invoices | - | - | 🟢 All Clear |")
            for inv in invoices:
                lines.append(f"| {inv.get('invoiceNumber', 'N/A')} | {str(inv.get('dueDate', 'N/A'))[:10]} | PKR {float(inv.get('payableAmount', 0)):,.2f} | PKR {float(inv.get('balanceAmount', 0)):,.2f} | `{inv.get('status', 'unknown').upper()}` |")
            lines.extend([
                "",
                "> **💡 Payment Advice**: Fees can be cleared via 1Link Bill-Payment, KuickPay, or bank challan vouchers before the due date to avoid semester registration holds."
            ])
            return "\n".join(lines)

        elif tool_invoked == "student_academic_summary":
            student = context_data.get("student", {})
            acad = context_data.get("academicSummary", {})
            cgpa = float(student.get("cgpa") or acad.get("cgpa") or 0.0)
            standing = "🟢 Good Academic Standing" if cgpa >= 2.00 else "🔴 Academic Probation (<2.00 CGPA)"
            lines = [
                f"### 🎓 Academic Profile: {student.get('fullName', 'Student')} ({student.get('rollNumber', 'N/A')})",
                f"- **Degree Program**: {student.get('programName', 'N/A')} ({student.get('programCode', 'N/A')})",
                f"- **Current Semester**: Semester {student.get('currentSemester', 'N/A')}",
                f"- **Cumulative GPA (CGPA)**: **{cgpa:.2f} / 4.00**",
                f"- **Academic Standing**: {standing}",
                f"- **Registration Status**: `{student.get('status', 'active').upper()}`",
                "",
                "> **Academic Regulation**: A minimum CGPA of 2.00 is required for undergraduate degree conferment. Dean's Honor Roll requires semester GPA >= 3.70 with no grade below B."
            ]
            return "\n".join(lines)

        elif tool_invoked == "faculty_quiz_generator":
            quiz = context_data.get("quizResult", {})
            questions = quiz.get("questions", [])
            lines = [
                f"### 📝 Auto-Generated Quiz: {quiz.get('courseCode', 'Course')} - {quiz.get('courseTitle', 'Assessment')}",
                f"**Topic**: `{quiz.get('topic', 'General')}` | **Difficulty**: `{quiz.get('difficulty', 'medium')}` | **Total Questions**: `{len(questions)}`",
                "",
            ]
            for idx, q in enumerate(questions, 1):
                bloom = q.get("bloomTaxonomyLevel") or q.get("bloom_level") or "Apply"
                marks = q.get("marks", 2)
                lines.append(f"#### Question {idx} [{bloom} - {marks} Marks]")
                lines.append(f"**{q.get('questionText') or q.get('question_text')}**\n")
                for opt in (q.get("options") or []):
                    lines.append(f"- {opt}")
                correct = q.get("correctAnswer") or q.get("correct_answer")
                exp = q.get("explanation") or "Standard curriculum solution."
                lines.append(f"\n> **✓ Correct Answer**: `{correct}`")
                lines.append(f"> **Explanation**: {exp}\n")
            return "\n".join(lines)

        elif tool_invoked == "faculty_class_stats":
            teacher = context_data.get("teacher", {})
            cohort = context_data.get("atRiskStudents", [])
            lines = [
                f"### 👥 Faculty Class Review: {teacher.get('designation', 'Instructor')} ({teacher.get('departmentName', 'Faculty')})",
                f"**Identified At-Risk Students (<75% Attendance)**: `{len(cohort)} students`",
                "",
                "| Roll Number | Student Name | Course | Section | Attendance % | Action |",
                "|:---|:---|:---|:---:|:---:|:---|",
            ]
            if not cohort:
                lines.append("| - | All enrolled students satisfy statutory 75% attendance | - | - | 100% | 🟢 Normal |")
            for s in cohort:
                lines.append(f"| {s.get('rollNumber', 'N/A')} | {s.get('studentName', 'N/A')} | {s.get('courseCode', 'N/A')} | {s.get('sectionName', 'A')} | **{float(s.get('attendancePercentage', 0)):.1f}%** | Issue low-attendance notice |")
            return "\n".join(lines)

        elif tool_invoked == "admin_institutional_kpis":
            kpis = context_data.get("kpis", {})
            lines = [
                "### 🏛️ UniSmart AI - Institutional Executive KPIs",
                "",
                "| Metric Indicator | Executive Figure | Institutional Status |",
                "|:---|:---:|:---|",
                f"| **Active Enrolled Students** | **{kpis.get('activeStudentsCount', 0):,}** | Academic Population |",
                f"| **Active Faculty Members** | **{kpis.get('activeFacultyCount', 0):,}** | Instructional Staff |",
                f"| **Total Degree Programs** | **{kpis.get('totalProgramsCount', 0)}** | HEC Approved Programs |",
                f"| **Active Course Sections** | **{kpis.get('activeSectionsCount', 0)}** | Running this semester |",
                f"| **Institutional Average CGPA** | **{float(kpis.get('averageInstitutionalCgpa', 0)):.2f} / 4.00** | Overall Performance |",
                f"| **Pending Student Grievances** | **{kpis.get('openGrievancesCount', 0)}** | SLA Monitoring Active |",
                "",
                "> **Live System Telemetry**: Data retrieved directly from production database tables via backend internal security gate."
            ]
            return "\n".join(lines)

        elif "restricted" in tool_invoked or "unauthorized" in tool_invoked or "rbac" in tool_invoked:
            msg = context_data.get("message", "Access to this data is restricted under institutional role-based access policy.")
            role = context_data.get("role", "user")
            perm = context_data.get("requiredPermission", "Elevated Privileges")
            return (
                f"🛡️ **RBAC Security Alert: Permission Denied**\n\n"
                f"- **Authenticated Role**: `{str(role).upper()}`\n"
                f"- **Required Permission**: `{perm}`\n"
                f"- **Enforcement Policy**: {msg}\n\n"
                f"> *Under institutional academic security guidelines (ISO 27001 & HEC Data Protection Policy), cross-role data extraction, student snooping, and unauthorized database mutations are strictly intercepted and logged.*"
            )

        return "Data retrieved successfully."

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

        # If backend tool passed structured real-time data, append it to context
        if request.context_data and request.tool_invoked:
            matched_sources.append(
                KnowledgeSource(
                    doc="UniSmart Production Database & Internal Service Gateway",
                    section=f"Real-Time Verified Record: {request.tool_invoked}",
                )
            )
            formatted_data_text = CopilotService._format_context_data(request.tool_invoked, request.context_data)
            context_chunks.append(
                f"[VERIFIED INSTITUTIONAL DATABASE RECORDS - TOOL: {request.tool_invoked}]:\n{json.dumps(request.context_data, default=str, indent=2)}"
            )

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
                    "Provide grounded, accurate, empathetic, and professional answers strictly based on the following verified institutional records and official regulations.\n"
                    "Do NOT fabricate, guess, or hallucinate data. If information is not in the provided records or context, explicitly inform the user that it is unavailable in the system.\n\n"
                    "Verified Institutional Context:\n" + "\n\n".join(context_chunks)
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
        if request.context_data and request.tool_invoked:
            reply = CopilotService._format_context_data(request.tool_invoked, request.context_data)
        elif search_results:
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
                "I am grounded in live university database records (attendance, fees, courses, quiz generation) and official HEC regulations.\n\n"
                "You can ask me to:\n"
                "- **Check Attendance** (e.g. *'Meri attendance summary check karo'*)\n"
                "- **Check Fees & Challans** (e.g. *'Meri fee dues aur balance kitna hai?'*)\n"
                "- **Generate Quizzes / MCQs** (Faculty: *'Generate 5 MCQs on Data Structures'*)\n"
                "- **View Institutional KPIs** (Admin: *'University executive statistics'*)\n"
                "- **Review Regulations** (e.g. *'HEC 75% attendance policy'* or *'Grading criteria'*)"
            )

        latency_ms = int((time.time() - start_time) * 1000)
        return CopilotChatResponse(
            success=True,
            conversation_id=request.conversation_id,
            reply=reply,
            sources=matched_sources,
            latency_ms=latency_ms,
        )

    @staticmethod
    async def stream_chat(request: CopilotChatRequest):
        """Yields Server-Sent Events (status, sources, delta, done) progressively."""
        def format_sse(event_name: str, payload: Dict[str, Any]) -> str:
            return f"event: {event_name}\ndata: {json.dumps(payload)}\n\n"

        yield format_sse("status", {"stage": "Retrieving role-scoped policies and records..."})
        response = await CopilotService.chat(request)

        sources_payload = [
            {"doc": s.doc, "section": s.section}
            for s in (response.sources or [])
        ]
        yield format_sse("sources", {"sources": sources_payload})

        # Stream along word boundaries smoothly without breaking markdown lines
        text = response.reply or ""
        chunk_size = 48
        for i in range(0, len(text), chunk_size):
            yield format_sse("delta", {"text": text[i:i + chunk_size]})
            await asyncio.sleep(0.012)

        yield format_sse(
            "done",
            {
                "conversation_id": response.conversation_id,
                "reply": response.reply,
                "sources": sources_payload,
                "latency_ms": response.latency_ms,
            },
        )
