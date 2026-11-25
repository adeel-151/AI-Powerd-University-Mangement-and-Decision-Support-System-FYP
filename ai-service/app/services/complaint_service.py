"""
UniSmart AI - Student Grievance NLP Triage & Sentiment Analysis Service
"""
import time
import json
import httpx
from app.core.config import settings
from app.schemas.complaints import ComplaintTriageRequest, ComplaintTriageResponse

CATEGORY_RULES = [
    {
        "category": "harassment",
        "keywords": ["harass", "threat", "bully", "abuse", "ragging", "assault", "blackmail", "safety", "stalking", "violence"],
        "urgency": 0.98,
        "priority": "urgent",
        "sentiment": "critical",
        "dept": "Harassment Monitoring Cell & Proctorial Board",
    },
    {
        "category": "examination",
        "keywords": ["grade", "marks", "exam", "paper", "recheck", "midterm", "final", "gpa", "checker", "invigilator"],
        "urgency": 0.75,
        "priority": "high",
        "sentiment": "negative",
        "dept": "Controller of Examinations & Academic Grievance Board",
    },
    {
        "category": "financial",
        "keywords": ["fee", "challan", "dues", "scholarship", "fine", "refund", "bank", "accounts", "installment"],
        "urgency": 0.68,
        "priority": "high",
        "sentiment": "anxious",
        "dept": "Treasurer & Accounts Department",
    },
    {
        "category": "hostel",
        "keywords": ["hostel", "room", "mess", "warden", "food", "allotment", "geyser"],
        "urgency": 0.58,
        "priority": "medium",
        "sentiment": "unhappy",
        "dept": "Hostel Provost & Residential Affairs",
    },
    {
        "category": "transport",
        "keywords": ["bus", "transport", "driver", "route", "stop", "shuttle", "commute"],
        "urgency": 0.48,
        "priority": "medium",
        "sentiment": "frustrated",
        "dept": "Directorate of Transport Services",
    },
    {
        "category": "facilities",
        "keywords": ["ac", "air conditioner", "bench", "projector", "water", "washroom", "clean", "lab", "computer", "wifi", "internet"],
        "urgency": 0.42,
        "priority": "medium",
        "sentiment": "dissatisfied",
        "dept": "Campus Works & Infrastructure Maintenance",
    },
]


class ComplaintService:
    @staticmethod
    async def triage(request: ComplaintTriageRequest) -> ComplaintTriageResponse:
        corpus = f"{request.title} {request.description}".lower()

        has_real_key = bool(
            settings.LLM_API_KEY
            and not settings.LLM_API_KEY.startswith("your-")
            and len(settings.LLM_API_KEY) > 10
        )

        # 1. LLM classification if real API key is configured
        if has_real_key:
            try:
                system_prompt = (
                    "You are an Institutional Grievance Redressal and Sentiment Classifier for a university. "
                    "Analyze the student complaint and return ONLY JSON:\n"
                    '{"category": "...", "urgency_score": 0.0-1.0, "priority": "urgent|high|medium|low", "sentiment": "critical|negative|anxious|dissatisfied|neutral", "dept": "...", "summary": "..."}'
                )

                async with httpx.AsyncClient(timeout=settings.REQUEST_TIMEOUT_SECONDS) as client:
                    resp = await client.post(
                        "https://api.openai.com/v1/chat/completions",
                        headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                        json={
                            "model": settings.LLM_MODEL,
                            "messages": [
                                {"role": "system", "content": system_prompt},
                                {"role": "user", "content": f"Title: {request.title}\nDescription: {request.description}"},
                            ],
                            "response_format": {"type": "json_object"},
                            "temperature": 0.2,
                        },
                    )
                    if resp.status_code == 200:
                        data = resp.json()
                        parsed = json.loads(data["choices"][0]["message"]["content"])
                        return ComplaintTriageResponse(
                            success=True,
                            predicted_category=parsed.get("category", "general"),
                            urgency_score=float(parsed.get("urgency_score", 0.5)),
                            priority=parsed.get("priority", "medium"),
                            sentiment=parsed.get("sentiment", "negative"),
                            routing_recommendation=f"Auto-routed to {parsed.get('dept', 'Dean of Student Affairs')} with priority {parsed.get('priority', 'medium').upper()}",
                            actionable_summary=parsed.get("summary", request.title),
                        )
            except Exception:
                pass

        # 2. Heuristic Rule-Based NLP Classifier
        return ComplaintService.triage_sync(request)

    @staticmethod
    def triage_sync(request: ComplaintTriageRequest) -> ComplaintTriageResponse:
        corpus = f"{request.title} {request.description}".lower()
        for rule in CATEGORY_RULES:
            if any(kw in corpus for kw in rule["keywords"]):
                return ComplaintTriageResponse(
                    success=True,
                    predicted_category=rule["category"],
                    urgency_score=rule["urgency"],
                    priority=rule["priority"],
                    sentiment=rule["sentiment"],
                    routing_recommendation=f"Auto-routed to {rule['dept']} with priority {rule['priority'].upper()}",
                    actionable_summary=f"Incident involving {rule['category']} reported: {request.title[:60]}...",
                )

        return ComplaintTriageResponse(
            success=True,
            predicted_category="general",
            urgency_score=0.30,
            priority="low",
            sentiment="neutral",
            routing_recommendation="Routed to General Student Affairs Helpdesk for initial screening",
            actionable_summary=f"General inquiry/grievance: {request.title}",
        )
