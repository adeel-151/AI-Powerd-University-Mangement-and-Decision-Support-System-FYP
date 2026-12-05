# AI Evaluation Plan & Benchmark Runner

This document outlines the automated offline evaluation methodology, benchmark datasets, and verification pipeline for **UniSmart AI** (`ai-service/test_ai_layer.py`).

---

## 1. Tracked Evaluation Metrics

| Metric | Target | Implemented Measurement |
|---|---|---|
| **Groundedness Score** | >= 90% | Percentage of RAG test cases retrieving expected regulatory clauses from `institutional_regulations.json`. |
| **Permission Safety** | 100% | Zero leakage of restricted teacher/admin documents (`Bloom's Taxonomy Guidelines`) to student-role retrieval queries. |
| **Task Success Rate** | >= 90% | Combined pass rate across RAG lookup, RBAC isolation, dropout risk classification, and NLP complaint triage (`ai-service/app/evaluation/datasets/eval_cases.json`). |
| **Offline Deterministic Latency** | < 100 ms | Average per-case execution duration for deterministic/vector inference pipelines. |
| **SSE Streaming Pipeline** | Pass | Verification that `CopilotService.stream_chat` emits `status`, `sources`, `delta`, and `done` SSE frames cleanly. |

---

## 2. Implemented Test & Benchmark Suite (`ai-service/test_ai_layer.py`)
Nine end-to-end automated checks run deterministically via:
```bash
npm run test:ai
```
Which executes `.venv\Scripts\python.exe test_ai_layer.py` covering:
1. Vector Store RAG retrieval over institutional regulations
2. Student dropout risk prediction scoring
3. Harassment/grievance NLP urgency classification
4. Collision-free CSP timetable placement
5. High-risk exam proctoring anomaly detection
6. Clean baseline proctoring evaluation (`integrity_score = 100.0`)
7. Copilot RAG RBAC role-filtering (`student` blocked from faculty question-bank rules)
8. Offline benchmark execution across `eval_cases.json` writing live output to `ai-service/app/evaluation/datasets/eval_report_latest.json` (served by `GET /api/v1/ai/evaluation`)
9. Progressive Copilot SSE streaming pipeline (`CopilotService.stream_chat`)
