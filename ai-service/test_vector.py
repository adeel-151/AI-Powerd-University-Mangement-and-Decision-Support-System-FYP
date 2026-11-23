import os
import sys

# Ensure app is discoverable
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.schemas.copilot import KnowledgeSource
from app.services.vector_store import vector_store

print("=================================================")
print("🤖 UNISMART AI - VECTOR RETRIEVAL TEST SUITE")
print("=================================================")

test_cases = [
    {
        "query": "What are the HEC rules regarding 75 percent attendance?",
        "expected_section": "Attendance Requirements & Examination Eligibility",
    },
    {
        "query": "What is the requirement for qualifying for the Dean's Honor List?",
        "expected_section": "Dean's Honor List & Merit Criteria",
    },
    {
        "query": "What happens if a student switches tabs or copies text in online quizzes?",
        "expected_section": "Online Examination Anti-Cheat & Real-Time Proctoring Rules",
    },
    {
        "query": "What are the rules regarding fee deadlines and admit card financial holds?",
        "expected_section": "Fee Payment Deadlines, Installment Schemes & Financial Holds",
    },
    {
        "query": "How does the university schedule timetable slots to avoid room collisions?",
        "expected_section": "Timetable Generation, Room Allocation & Conflict Resolution",
    },
    {
        "query": "How are student complaints triaged and what is the SLA for harassment?",
        "expected_section": "Student Rights, Harassment Redressal & Resolution SLAs",
    },
]

passed = 0
for idx, tc in enumerate(test_cases, 1):
    q = tc["query"]
    expected = tc["expected_section"]
    hits = vector_store.search(q, top_k=2)

    if hits and hits[0]["section"] == expected:
        passed += 1
        print(f"[{idx}/{len(test_cases)}] PASS: '{q}'")
        print(f"       -> Matched [{hits[0]['section']}] with cosine similarity {hits[0]['score']}")
        print(f"       -> Doc: {hits[0]['doc']}")
    else:
        top_name = hits[0]["section"] if hits else "None"
        print(f"[{idx}/{len(test_cases)}] FAIL: '{q}' (Got: '{top_name}', Expected: '{expected}')")

print("=================================================")
print(f"RESULT: {passed}/{len(test_cases)} tests passed successfully!")
print("=================================================")

if passed != len(test_cases):
    sys.exit(1)
else:
    sys.exit(0)

