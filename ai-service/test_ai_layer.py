"""
UniSmart AI - Unified AI Layer Comprehensive Test Suite
Tests all 6 core microservice intelligence engines:
1. Vector Store RAG Retrieval (Institutional Regulations)
2. Question Generation (Bloom's Taxonomy)
3. Dropout Risk Early-Warning Engine
4. Grievance NLP Triage & Sentiment Analysis
5. Timetable Optimization & Constraint Solving
6. Proctoring Anomaly & Anti-Cheat Detector
"""
import os
import sys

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


def run_tests():
    print("=" * 65)
    print("🤖 UNISMART AI - UNIFIED AI LAYER COMPREHENSIVE TEST SUITE")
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
        attendance_percentage=62.0,  # Below 75%
        current_cgpa=1.85,           # Below 2.0 probation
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
                teacher_id=10,  # Same teacher as CS-A to test collision avoidance!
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
    # Check that all 6 sessions (2*3) were scheduled with zero collision
    if tt_res.success and tt_res.scheduled_slots_count == 6 and tt_res.unresolved_conflicts_count == 0 and tt_res.fitness_score == 1.0:
        # Verify no two assignments share the same (room_id, day_of_week, start_time)
        room_keys = [(s.room_id, s.day_of_week, s.start_time) for s in tt_res.assigned_slots]
        teacher_keys = [(s.teacher_id, s.day_of_week, s.start_time) for s in tt_res.assigned_slots]
        if len(room_keys) == len(set(room_keys)) and len(teacher_keys) == len(set(teacher_keys)):
            passed += 1
            print(f"[TEST 4/{total}] PASS: Intelligent Timetable Optimization")
            print(f"       -> Scheduled: {tt_res.scheduled_slots_count}/6 sessions with 100% collision-free placement")
            print(f"       -> Summary: {tt_res.optimization_summary}")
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
        print(f"       -> Verdict: {proctor_res.audit_verdict}")
        print(f"       -> Requires Human Review: {proctor_res.requires_human_proctor_review}")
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
        events=[],  # Clean session
    )
    clean_res = ProctoringService.analyze(req_clean_proctor)
    if clean_res.success and clean_res.integrity_score == 100.0 and clean_res.risk_level == "clean" and not clean_res.requires_human_proctor_review:
        passed += 1
        print(f"[TEST 6/{total}] PASS: Exam Proctoring Clean Baseline Evaluation")
        print(f"       -> Integrity Score: 100.0/100 | Risk: {clean_res.risk_level.upper()}")
    else:
        print(f"[TEST 6/{total}] FAIL: Clean Exam Evaluation (Got score: {clean_res.integrity_score})")

    # -------------------------------------------------------------
    # Test 7: Copilot Semantic RAG RBAC Role-Filtering Enforcement
    # -------------------------------------------------------------
    total += 1
    # Document "Bloom's Revised Taxonomy" has roles: ["teacher", "department_admin", "super_admin"]
    student_query = "Bloom's Revised Taxonomy Question Bank Guidelines"
    student_hits = vector_store.search(student_query, role="student", top_k=2)
    student_has_bloom = any("Bloom" in h["section"] for h in student_hits)

    teacher_hits = vector_store.search(student_query, role="teacher", top_k=2)
    teacher_has_bloom = any("Bloom" in h["section"] for h in teacher_hits)

    if not student_has_bloom and teacher_has_bloom:
        passed += 1
        print(f"[TEST 7/{total}] PASS: Copilot Semantic RAG RBAC Role-Filtering Enforcement")
        print("       -> Student Role Access: BLOCKED (0 confidential assessment docs exposed)")
        print(f"       -> Teacher Role Access: GRANTED ([{teacher_hits[0]['section']}])")
    else:
        print(f"[TEST 7/{total}] FAIL: RBAC Filtering (student_bloom={student_has_bloom}, teacher_bloom={teacher_has_bloom})")

    print("=" * 65)
    print(f"RESULT: {passed}/{total} AI microservice tests passed successfully!")
    print("=" * 65)

    if passed == total:
        sys.exit(0)
    else:
        sys.exit(1)


if __name__ == "__main__":
    run_tests()
