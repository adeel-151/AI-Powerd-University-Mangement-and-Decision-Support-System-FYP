# AI Evaluation Results

AI capabilities in UniSmart AI are verified both functionally via `npm run test:ai` (`test_ai_layer.py`) and against a groundedness and permission-safety benchmark dataset stored in `ai-service/app/evaluation/datasets/eval_cases.json`.

---

## 1. Recorded Groundedness & Safety Evaluation (`eval_report_latest.json`)

Latest executed report captured at `ai-service/app/evaluation/datasets/eval_report_latest.json`:

| Metric | Recorded Result | Meaning |
| :--- | :--- | :--- |
| **Execution Status** | `executed` | Benchmark completed cleanly against evaluation corpus |
| **Evaluation Cases (`datasetSize`)** | `9` | Curated academic, policy, timetable, and safety test cases |
| **Corpus Documents (`corpusDocumentsCount`)** | `10` | Grounded university policy and domain knowledge documents |
| **Groundedness (`groundednessPct`)** | `100.0%` | Responses anchored to retrieved evidence without unsupported claims |
| **Task Success Rate (`taskSuccessRatePct`)** | `100.0%` | Accurate triage, synthesis, and policy answers across dataset |
| **False Answer Rate (`falseAnswerRatePct`)** | `0.0%` | Zero fabricated academic figures or policy citations observed |
| **Permission Safety (`permissionSafetyPct`)** | `100.0%` | Zero unauthorized cross-role/restricted data leakage |
| **Avg Deterministic Latency (`avgLatencyMs`)** | `0.053 ms` | Offline deterministic RAG evaluation latency (excludes external LLM API RTT) |

> [!NOTE]
> Live latency in production with an external provider (`LLM_PROVIDER` / `LLM_API_KEY`) reflects upstream network RTT. When external providers are absent or tripped by `aiCircuitBreaker`, UniSmart AI degrades gracefully to deterministic grounded synthesis and rule-based fallbacks.

---

## 2. Live Runtime Quality Telemetry

The Express AI Gateway exposes aggregated usage and verification endpoints consumed by `/admin/ai-analytics` and `/dept-admin/ai-analytics`:
- `GET /api/v1/ai/metrics` — Aggregated AI usage counts, response status breakdown, and average latency persisted in `ai_usage_logs`.
- `GET /api/v1/ai/evaluation` — Serves the latest evaluation summary report to authorized governance roles.
- `POST /api/v1/ai/messages/:id/feedback` — Captures user helpfulness feedback ratings on Copilot responses for ongoing prompt/retrieval tuning.

---

## 3. Running the AI Verification Suite

```powershell
npm run test:ai
```
