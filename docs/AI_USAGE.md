# Design Forge — AI Usage, Prompt Engineering & Engineering Decisions

**Project:** Design Forge  
**Deliverable:** AI Usage & Decision Log (Assignment Section 6)  
**Status:** Implemented & Verified in Source Code

---

## 1. Purpose of AI-Assisted Evaluation in Design Forge

In Low-Level Design (LLD), evaluating solutions requires qualitative architectural judgment rather than binary test-case execution. Unlike algorithmic problems where execution outputs can be checked against ground-truth vectors, an LLD problem (such as a multi-floor parking lot or elevator controller) admits multiple valid class decompositions and pattern choices.

However, unconstrained AI evaluation introduces significant risks:
- **Hallucinated or Generic Feedback:** Without rigid scaffolding, an LLM defaults to polite encouragement or vague advice (e.g. "consider SOLID principles").
- **Arbitrary Scoring:** Simply asking an LLM to "score this design out of 100" results in high variance and zero explainability.
- **Flaky Dependencies:** Real-world network drops, rate limits, or expired API keys can break the learner's practice loop if the system has no deterministic fallback.

**Design Forge resolves this by using AI strictly as a qualitative rubric evaluator within a hybrid architecture:**
1. **Deterministic Layer (`ISubmissionValidator` & `DeterministicEvaluator`):** Enforces completeness, required fields, minimum length thresholds, state machine transitions, and duplicate submission idempotency.
2. **AI Layer (`GeminiAiEvaluator`):** Evaluates object-oriented dimensions, quotes candidate evidence, identifies architectural concerns, and formulates actionable recommendations.
3. **Orchestrator Layer (`HybridEvaluator`):** Dispatches to Gemini when available; seamlessly degrades to deterministic heuristic evaluation if Gemini is offline, unconfigured, or rate-limited.

---

## 2. Prompt Engineering & Schema Enforcement

The AI evaluator is implemented in [server/src/services/evaluators/GeminiAiEvaluator.js](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/server/src/services/evaluators/GeminiAiEvaluator.js).

### Configuration & Hyperparameters:
- **Model:** `gemini-2.5-flash` (or configured via `GEMINI_MODEL`).
- **Temperature:** `0.2` — Kept deliberately low to minimize creative drift and maximize adherence to the candidate's actual text.
- **Response Format:** `application/json` (`generationConfig.responseMimeType = "application/json"`).
- **Execution Guard:** 12-second timeout using Node's native `AbortController`.

### Standardized Evaluation Output Shape:
To prevent unconstrained responses, the model is required to return a strict JSON payload matching our domain model:

```json
{
  "overallScore": 85,
  "summary": "Concise 2-3 sentence overview of the candidate's architecture.",
  "feedbacks": [
    {
      "criterion": "REQUIREMENT_COVERAGE | CLASS_RESPONSIBILITIES | ENCAPSULATION_AND_INTERFACES | DESIGN_TRADE_OFFS",
      "score": 85,
      "evidence": "Direct excerpt quoted verbatim from the candidate's submitted text.",
      "concern": "Specific architectural weakness, coupling smell, or missing requirement.",
      "suggestion": "Concrete, actionable recommendation to refine the design on the next retry.",
      "confidence": 0.95
    }
  ]
}
```

### Prompt Scaffolding:
The prompt passes the formal problem specification, functional requirements, and constraints alongside the four candidate design sections:
1. Requirements & Assumptions
2. Classes & Responsibilities
3. Relationships & Interfaces
4. Design Reasoning & Trade-offs

The model is explicitly instructed:
- *Evidence quotes MUST be direct excerpts from the candidate's text.*
- *Scores must be calibrated integers between 0 and 100 based on standard design patterns and the Single Responsibility Principle.*
- *Suggestions must guide the learner on what to change in Attempt #2.*

---

## 3. Deterministic vs. AI Division of Responsibilities

| Dimension / Check | Deterministic Layer (`DeterministicEvaluator`) | AI Layer (`GeminiAiEvaluator`) |
|---|---|---|
| **Field Completeness** | Validates all 4 sections exist and exceed 20 characters | N/A |
| **State Machine Transition** | Moves attempt from `IN_PROGRESS` $\to$ `SUBMITTED` $\to$ `COMPLETED` | N/A |
| **Duplicate Prevention** | Idempotently returns cached evaluation on resubmission | N/A |
| **Rubric Scoring** | Heuristic scoring based on keyword detection & entity count | Deep semantic evaluation of class cohesion & SRP |
| **Evidence Extraction** | Extracts opening sentences of candidate sections | Quotes exact phrases where architectural flaws occur |
| **Constructive Suggestions**| Standard domain recommendations | Context-aware suggestions tailored to candidate's patterns |

---

## 4. Fallback Behavior & Graceful Degradation

If:
1. `GEMINI_API_KEY` is unset or set to placeholder in `.env`
2. The network request times out (exceeds 12 seconds)
3. Google Gemini returns an HTTP 429 (rate limited) or 500 error
4. The response JSON fails validation

`HybridEvaluator.js` catches the event, logs an informative system warning, and immediately executes `DeterministicEvaluator`. The learner receives a complete, structured evaluation report with heuristic scores, cited evidence, and actionable suggestions without seeing a broken page or 500 error.

---

## 5. Three Meaningful AI-Assisted Engineering Decisions

As required by Section 6 of the assignment, the following are 3 key AI-assisted decisions made during development:

### Decision 1: Monolithic Service Architecture vs. Microservices
- **What AI Suggested:** Early on, code assistants suggested spinning up a microservice architecture with a separate "Evaluation Worker Service", RabbitMQ broker, and Docker compose configuration.
- **Our Decision (Rejected):** Rejected microservices in favor of a clean modular monolith.
- **Reasoning:** Per the assignment guidelines (*"Do not spend the majority of your time on Kubernetes, microservices... A simple monolith is completely acceptable"*), microservices would add deployment friction and distributed failure modes without improving the core LLD learner loop. A monolith allowed us to build 9 comprehensive test suites and verify end-to-end integration reliably in seconds.

### Decision 2: Submission Format (Text Design vs. Code Compilation vs. UML Canvas)
- **What AI Suggested:** The AI proposed integrating a full Monaco code editor with Java compilation or an interactive drag-and-drop React Flow UML canvas.
- **Our Decision (Rejected & Replaced):** Rejected in favor of a structured 4-section Text Design schema.
- **Reasoning:** In LLD interviews, candidates are judged on how they decompose classes, assign responsibilities, and explain trade-offs—not on whether they remember exact Java boilerplate or diagram widget coordinates. A structured 4-section text submission captures 100% of the architectural signal with zero compilation flakiness, while keeping the domain model easily extensible for diagrams later (Assignment Change Test A).

### Decision 3: Grounded Evidence Extraction vs. Open-Ended Scoring
- **What AI Suggested:** A generic prompt asking Gemini to "Rate this Low-Level Design from 1 to 10 and give general tips."
- **Our Decision (Accepted & Scaffolding Enforced):** Enforced a strict rubric schema requiring direct quote evidence (`evidence: "..."`), identified architectural concerns, and actionable retry suggestions.
- **Reasoning:** Unconstrained scoring is subjective and useless for learning. By forcing the evaluation to cite exact evidence quotes from the candidate's submission, learners can immediately understand *why* their class coupling was penalized and *what* to fix in Attempt #2.

---

## 6. Security & Key Management

- `GEMINI_API_KEY` is loaded strictly on the backend via `process.env`.
- The key is **never** exposed to the frontend React application or client bundle.
- `.gitignore` strictly protects `.env`, `.env.local`, and any credential files.
- `.env.example` provides safe, non-sensitive placeholders (`GEMINI_API_KEY=your_gemini_api_key_here`).
