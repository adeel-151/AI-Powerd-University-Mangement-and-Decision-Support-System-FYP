"""
UniSmart AI - Online Examination Anti-Cheat & Proctoring Anomaly Detector
Real-Time Proctoring Telemetry Analysis & Integrity Scoring
"""
from collections import defaultdict
from typing import List
from app.schemas.proctoring import (
    ProctoringAnalysisRequest,
    ProctoringAnalysisResponse,
    ProctoringViolation,
)


class ProctoringService:
    @staticmethod
    def analyze(request: ProctoringAnalysisRequest) -> ProctoringAnalysisResponse:
        events = request.events
        event_counts = defaultdict(int)
        duration_outside = 0

        for ev in events:
            event_counts[ev.event_type] += 1
            if ev.event_type in ("tab_switch", "window_blur"):
                duration_outside += ev.duration_seconds or 0

        violations: List[ProctoringViolation] = []
        total_penalty = 0.0

        # 1. Tab switches / Window focus loss
        tab_switches = event_counts.get("tab_switch", 0) + event_counts.get("window_blur", 0)
        if tab_switches > 0:
            if tab_switches >= 6 or duration_outside > 60:
                pen = min(50.0, 20.0 + tab_switches * 5.0)
                sev = "severe"
            elif tab_switches >= 3 or duration_outside > 20:
                pen = 20.0
                sev = "high"
            else:
                pen = 5.0
                sev = "medium"

            total_penalty += pen
            violations.append(
                ProctoringViolation(
                    category="Focus Loss & Tab Switching",
                    severity=sev,
                    occurrences=tab_switches,
                    points_deducted=pen,
                    description=f"Student navigated away from examination portal {tab_switches} times (total {duration_outside}s off-screen).",
                )
            )

        # 2. Clipboard copy-paste attempts
        copy_attempts = event_counts.get("copy_paste", 0)
        if copy_attempts > 0:
            pen = min(35.0, copy_attempts * 15.0)
            sev = "severe" if copy_attempts >= 2 else "high"
            total_penalty += pen
            violations.append(
                ProctoringViolation(
                    category="Clipboard Tampering",
                    severity=sev,
                    occurrences=copy_attempts,
                    points_deducted=pen,
                    description=f"Detected {copy_attempts} clipboard copy/paste attempt(s) during active assessment.",
                )
            )

        # 3. Multiple faces detected in video frame
        multi_faces = event_counts.get("multiple_faces", 0)
        if multi_faces > 0:
            pen = min(40.0, multi_faces * 20.0)
            total_penalty += pen
            violations.append(
                ProctoringViolation(
                    category="Multiple Persons Detected",
                    severity="severe",
                    occurrences=multi_faces,
                    points_deducted=pen,
                    description=f"AI Vision proctor detected secondary individual in camera frame {multi_faces} time(s).",
                )
            )

        # 4. Absence from camera frame / No face
        no_face = event_counts.get("no_face", 0)
        if no_face > 0:
            pen = min(25.0, no_face * 8.0)
            total_penalty += pen
            violations.append(
                ProctoringViolation(
                    category="Absence From Camera Frame",
                    severity="medium",
                    occurrences=no_face,
                    points_deducted=pen,
                    description=f"Student face was not visible in camera feed {no_face} time(s).",
                )
            )

        # 5. Developer Tools inspection attempt
        devtools = event_counts.get("devtools_open", 0)
        if devtools > 0:
            pen = 40.0
            total_penalty += pen
            violations.append(
                ProctoringViolation(
                    category="Browser DevTools Tampering",
                    severity="severe",
                    occurrences=devtools,
                    points_deducted=pen,
                    description="Attempted to inspect browser developer console or tamper with quiz DOM elements.",
                )
            )

        integrity_score = max(0.0, 100.0 - total_penalty)
        cheat_prob = round(1.0 - (integrity_score / 100.0), 4)

        if integrity_score >= 90.0:
            risk_level = "clean"
            verdict = "Clear examination session. No significant anomalies or malpractice detected."
            needs_review = False
        elif integrity_score >= 75.0:
            risk_level = "low_suspicion"
            verdict = "Minor irregularities observed (e.g. momentary focus loss). Session acceptable."
            needs_review = False
        elif integrity_score >= 50.0:
            risk_level = "suspicious"
            verdict = "Multiple proctoring anomalies flagged. Recommended for secondary invigilator audit."
            needs_review = True
        elif integrity_score >= 25.0:
            risk_level = "high_risk"
            verdict = "Critical proctoring violations detected. High probability of academic dishonesty."
            needs_review = True
        else:
            risk_level = "disqualified"
            verdict = "Severe breach of institutional examination code. Immediate disciplinary review triggered."
            needs_review = True

        return ProctoringAnalysisResponse(
            success=True,
            exam_id=request.exam_id,
            student_id=request.student_id,
            integrity_score=round(integrity_score, 2),
            cheat_probability=cheat_prob,
            risk_level=risk_level,
            total_violations_count=len(violations),
            violations=violations,
            audit_verdict=verdict,
            requires_human_proctor_review=needs_review,
        )
