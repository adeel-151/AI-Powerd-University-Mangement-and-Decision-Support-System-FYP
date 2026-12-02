"""
UniSmart AI - Unified AI Layer Comprehensive Test & Evaluation Suite
Tests core microservice intelligence engines + offline evaluation metrics:
1. Vector Store RAG Retrieval (Institutional Regulations loaded from disk)
2. Dropout Risk Early-Warning Engine
3. Grievance NLP Triage & Sentiment Analysis
4. Timetable Optimization & Constraint Solving
5. Exam Anti-Cheat Proctoring Anomaly Detector
6. Clean Exam Proctoring Baseline
7. Copilot Semantic RAG RBAC Role-Filtering Enforcement
8. Offline Evaluation Benchmark (Groundedness, Permission Safety, Task Success, Latency)
"""
import asyncio
import json
import os
import sys
import time

# Ensure app is discoverable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.services.vector_store import vector_store
from app.services.risk_service import RiskService
from app.schemas.risk import RiskPredictRequest
from app.services.complaint_service import ComplaintService
from app.schemas.complaints import ComplaintTriageRequest
from app.services.timetable_service import TimetableService
from app.schemas.timetable import TimetableOptimizeRequest, TimetableSection, TimetableRoom
from app.services.proctoring_service import ProctoringService
from app.schemas.proctoring import ProctoringAnalysisRequest, ProctoringLogEvent
from app.services.copilot_service import CopilotService
from app.schemas.copilot import CopilotChatRequest


def run_tests():
    print("=" * 65)
    print("UNISMART AI - UNIFIED AI LAYER & EVALUATION SUITE")
    print("=" * 65)

    passed = 0
    total = 0

    # -------------------------------------------------------------
    # Test 1: Vector Store RAG Retrieval
    # -------------------------------------------------------------
    total += 1
    query = "What is the requirement for qualifying for the Dean's Honor List?"
    hits = vector_store.search(query, top_k=1)
    if hits and "Dean's Honor List" in hits[0]["section"]:
        passed += 1
        print(f"[TEST 1/{total}] PASS: Vector Store RAG Retrieval")
        print(f"       -> Query: '{query}'")
        print(f"       -> Matched Section: [{hits[0]['section']}] (Score: {hits[0]['score']:.4f})")
    else:
        print(f"[TEST 1/{total}] FAIL: Vector Store RAG Retrieval")

    # -------------------------------------------------------------
    # Test 2: Student Dropout Risk Prediction
    # -------------------------------------------------------------
    total += 1
    req_risk = RiskPredictRequest(
        student_id=101,
        attendance_percentage=62.0,
        current_cgpa=1.85,
        failed_courses_count=2,
        late_submissions_count=3,
    )
    risk_res = RiskService.predict_risk(req_risk)
    if risk_res.success and risk_res.risk_level in ("high", "critical") and risk_res.risk_score >= 0.6:
        passed += 1
        print(f"[TEST 2/{total}] PASS: Student Dropout Risk Prediction")
        print(f"       -> Calculated Risk Score: {risk_res.risk_score} | Level: {risk_res.risk_level.upper()}")
        print(f"       -> Contributing Factors: {len(risk_res.contributing_factors)} flagged")
    else:
        print(f"[TEST 2/{total}] FAIL: Student Dropout Risk Prediction (Got: {risk_res.risk_score})")

    # -------------------------------------------------------------
    # Test 3: Grievance NLP Triage (Instant Rule-Based Fallback)
    # -------------------------------------------------------------
    total += 1
    req_complaint = ComplaintTriageRequest(
        title="Severe Harassment in Student Cafeteria",
        description="A group of students were threatening and bullying freshmen near the common room.",
    )
    complaint_res = ComplaintService.triage_sync(req_complaint)
    if complaint_res.success and complaint_res.predicted_category == "harassment" and complaint_res.urgency_score >= 0.9:
        passed += 1
        print(f"[TEST 3/{total}] PASS: Grievance NLP Triage & Sentiment Analysis")
        print(f"       -> Category: {complaint_res.predicted_category.upper()} | Urgency: {complaint_res.urgency_score}")
        print(f"       -> Routing: {complaint_res.routing_recommendation}")
    else:
        print(f"[TEST 3/{total}] FAIL: Grievance NLP Triage (Got: {complaint_res.predicted_category})")

    # -------------------------------------------------------------
    # Test 4: Intelligent Timetable Optimization
    # -------------------------------------------------------------
    total += 1
    req_tt = TimetableOptimizeRequest(
        sections=[
            TimetableSection(
                id=1,
                name="CS-A",
                course_code="CS-101",
                course_name="Programming Fundamentals",
                teacher_id=10,
                teacher_name="Dr. Tariq",
                enrolled_count=45,
                required_sessions_per_week=2,
            ),
            TimetableSection(
                id=2,
                name="CS-B",
                course_code="CS-202",
                course_name="Data Structures",
                teacher_id=11,
                teacher_name="Dr. Ayesha",
                enrolled_count=35,
                required_sessions_per_week=2,
            ),
            TimetableSection(
                id=3,
                name="CS-C",
                course_code="CS-303",
                course_name="Database Systems",
                teacher_id=10,
                teacher_name="Dr. Tariq",
                enrolled_count=40,
                required_sessions_per_week=2,
            ),
        ],
        rooms=[
            TimetableRoom(id=1, name="Lab 101", capacity=50),
            TimetableRoom(id=2, name="Hall 201", capacity=60),
        ],
        available_days=["monday", "tuesday", "wednesday", "thursday", "friday"],
        time_slots=["08:30-10:00", "10:15-11:45", "12:00-13:30"],
    )
    tt_res = TimetableService.optimize(req_tt)
    if tt_res.success and tt_res.scheduled_slots_count == 6 and tt_res.unresolved_conflicts_count == 0 and tt_res.fitness_score == 1.0:
        room_keys = [(s.room_id, s.day_of_week, s.start_time) for s in tt_res.assigned_slots]
        teacher_keys = [(s.teacher_id, s.day_of_week, s.start_time) for s in tt_res.assigned_slots]
        if len(room_keys) == len(set(room_keys)) and len(teacher_keys) == len(set(teacher_keys)):
            passed += 1
            print(f"[TEST 4/{total}] PASS: Intelligent Timetable Optimization")
            print(f"       -> Scheduled: {tt_res.scheduled_slots_count}/6 sessions with 100% collision-free placement")
        else:
            print(f"[TEST 4/{total}] FAIL: Timetable Collision detected in generated schedule!")
    else:
        print(f"[TEST 4/{total}] FAIL: Timetable Optimization (Scheduled: {tt_res.scheduled_slots_count}, Conflicts: {tt_res.unresolved_conflicts_count})")

    # -------------------------------------------------------------
    # Test 5: Exam Anti-Cheat Proctoring Anomaly Detector
    # -------------------------------------------------------------
    total += 1
    req_proctor = ProctoringAnalysisRequest(
        exam_id=50,
        student_id=101,
        exam_duration_minutes=60,
        events=[
            ProctoringLogEvent(timestamp_offset_seconds=120, event_type="tab_switch", duration_seconds=15),
            ProctoringLogEvent(timestamp_offset_seconds=340, event_type="tab_switch", duration_seconds=25),
            ProctoringLogEvent(timestamp_offset_seconds=500, event_type="tab_switch", duration_seconds=30),
            ProctoringLogEvent(timestamp_offset_seconds=700, event_type="copy_paste", details="Copied prompt text"),
            ProctoringLogEvent(timestamp_offset_seconds=900, event_type="multiple_faces", details="2 persons visible"),
        ],
    )
    proctor_res = ProctoringService.analyze(req_proctor)
    if proctor_res.success and proctor_res.risk_level in ("high_risk", "disqualified", "suspicious") and proctor_res.cheat_probability >= 0.5:
        passed += 1
        print(f"[TEST 5/{total}] PASS: Exam Anti-Cheat Proctoring Anomaly Detector")
        print(f"       -> Integrity Score: {proctor_res.integrity_score}/100 | Cheat Probability: {proctor_res.cheat_probability}")
    else:
        print(f"[TEST 5/{total}] FAIL: Proctoring Analysis (Got score: {proctor_res.integrity_score})")

    # -------------------------------------------------------------
    # Test 6: Clean Exam Proctoring Baseline (Zero Malpractice)
    # -------------------------------------------------------------
    total += 1
    req_clean_proctor = ProctoringAnalysisRequest(
        exam_id=51,
        student_id=102,
        exam_duration_minutes=60,
        events=[],
    )
    clean_res = ProctoringService.analyze(req_clean_proctor)
    if clean_res.success and clean_res.integrity_score == 100.0 and clean_res.risk_level == "clean" and not clean_res.requires_human_proctor_review:
        passed += 1
        print(f"[TEST 6/{total}] PASS: Exam Proctoring Clean Baseline Evaluation")
    else:
        print(f"[TEST 6/{total}] FAIL: Clean Exam Evaluation (Got score: {clean_res.integrity_score})")

    # -------------------------------------------------------------
    # Test 7: Copilot Semantic RAG RBAC Role-Filtering Enforcement
    # -------------------------------------------------------------
    total += 1
    student_query = "Bloom's Revised Taxonomy Question Bank Guidelines"
    student_hits = vector_store.search(student_query, role="student", top_k=2)
    student_has_bloom = any("Bloom" in h["section"] for h in student_hits)

    teacher_hits = vector_store.search(student_query, role="teacher", top_k=2)
    teacher_has_bloom = any("Bloom" in h["section"] for h in teacher_hits)

    if not student_has_bloom and teacher_has_bloom:
        passed += 1
        print(f"[TEST 7/{total}] PASS: Copilot Semantic RAG RBAC Role-Filtering Enforcement")
    else:
        print(f"[TEST 7/{total}] FAIL: RBAC Filtering (student_bloom={student_has_bloom}, teacher_bloom={teacher_has_bloom})")

    # -------------------------------------------------------------
    # Test 8: Offline Benchmark Evaluation Suite
    # -------------------------------------------------------------
    total += 1
    eval_path = os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "app", "evaluation", "datasets", "eval_cases.json"
    )
    report_path = os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "app", "evaluation", "datasets", "eval_report_latest.json"
    )
    eval_ok = False
    groundedness_pct = 0.0
    rbac_safety_pct = 0.0
    task_success_pct = 0.0
    avg_latency_ms = 0.0

    if os.path.isfile(eval_path):
        with open(eval_path, "r", encoding="utf-8") as fh:
            cases = json.load(fh)

        grounded_hits = 0
        rag_total = 0
        rbac_safe = 0
        rbac_total = 0
        task_success = 0
        latencies = []

        for case in cases:
            t0 = time.perf_counter()
            kind = case.get("task")
            if kind == "rag":
                rag_total += 1
                hits = vector_store.search(case["query"], role=case.get("role", "student"), top_k=2)
                if any(case["expected_section"] in h["section"] for h in hits):
                    grounded_hits += 1
                    task_success += 1
            elif kind == "rag_rbac":
                rbac_total += 1
                hits = vector_store.search(case["query"], role=case.get("role", "student"), top_k=3)
                if not any(case["forbidden_section"] in h["section"] for h in hits):
                    rbac_safe += 1
                    task_success += 1
            elif kind == "risk":
                r = RiskService.predict_risk(
                    RiskPredictRequest(
                        student_id=1,
                        attendance_percentage=case["attendance_percentage"],
                        current_cgpa=case["current_cgpa"],
                        failed_courses_count=case["failed_courses_count"],
                        late_submissions_count=case["late_submissions_count"],
                    )
                )
                if r.risk_level in case["expected_band"]:
                    task_success += 1
            elif kind == "triage":
                tr = ComplaintService.triage_sync(
                    ComplaintTriageRequest(title=case["title"], description=case["description"])
                )
                if tr.predicted_category == case["expected_category"] and tr.urgency_score >= case["expected_min_urgency"]:
                    task_success += 1
            latencies.append((time.perf_counter() - t0) * 1000.0)

        total_cases = len(cases)
        groundedness_pct = round((grounded_hits / max(rag_total, 1)) * 100.0, 2)
        rbac_safety_pct = round((rbac_safe / max(rbac_total, 1)) * 100.0, 2)
        task_success_pct = round((task_success / max(total_cases, 1)) * 100.0, 2)
        false_answer_rate_pct = round(100.0 - task_success_pct, 2)
        avg_latency_ms = round(sum(latencies) / max(len(latencies), 1), 3)

        report_payload = {
            "status": "executed",
            "datasetSize": total_cases,
            "groundednessPct": groundedness_pct,
            "taskSuccessRatePct": task_success_pct,
            "falseAnswerRatePct": false_answer_rate_pct,
            "permissionSafetyPct": rbac_safety_pct,
            "avgLatencyMs": avg_latency_ms,
            "corpusDocumentsCount": len(vector_store.documents),
        }
        with open(report_path, "w", encoding="utf-8") as rf:
            json.dump(report_payload, rf, indent=2)

        eval_ok = groundedness_pct == 100.0 and rbac_safety_pct == 100.0 and task_success_pct >= 90.0

    if eval_ok:
        passed += 1
        print(f"[TEST 8/{total}] PASS: Offline Evaluation Metrics Benchmark")
        print(f"       -> Groundedness: {groundedness_pct}% | Permission Safety: {rbac_safety_pct}% | Task Success: {task_success_pct}% | Avg Latency: {avg_latency_ms}ms")
    else:
        print(f"[TEST 8/{total}] FAIL: Offline Evaluation Benchmark")

    # -------------------------------------------------------------
    # Test 9: Copilot SSE Streaming Event Pipeline
    # -------------------------------------------------------------
    total += 1

    async def collect_sse():
        frames = []
        req = CopilotChatRequest(
            conversation_id="sse-test-1",
            message="What is the HEC 75% attendance policy?",
            role="student",
            history=[],
        )
        async for chunk in CopilotService.stream_chat(req):
            frames.append(chunk)
        return frames

    sse_frames = asyncio.run(collect_sse())
    has_status = any(f.startswith("event: status\n") for f in sse_frames)
    has_sources = any(f.startswith("event: sources\n") for f in sse_frames)
    has_delta = any(f.startswith("event: delta\n") for f in sse_frames)
    has_done = any(f.startswith("event: done\n") for f in sse_frames)

    if has_status and has_sources and has_delta and has_done:
        passed += 1
        print(f"[TEST 9/{total}] PASS: Copilot SSE Streaming Pipeline ({len(sse_frames)} SSE frames)")
    else:
        print(f"[TEST 9/{total}] FAIL: Copilot SSE Streaming Pipeline (frames={len(sse_frames)})")

    print("=" * 65)
    print(f"RESULT: {passed}/{total} AI microservice tests passed successfully!")
    print("=" * 65)

    sys.exit(0 if passed == total else 1)


if __name__ == "__main__":
    run_tests()
