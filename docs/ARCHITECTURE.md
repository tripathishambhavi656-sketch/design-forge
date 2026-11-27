# Design Forge — Architecture & Design Note

**Project:** Design Forge  
**Deliverable:** Design Note & Architecture Specification (Assignment Section 7)  
**Status:** Implemented & Verified

---

## 1. System Overview

**Design Forge** is built as a clean, modular monolith designed for focused Low-Level Design practice, submission evaluation, and attempt history tracking.

The application follows clean architecture principles, separating the user interface, REST routing, domain models, evaluation services, and relational persistence.

```mermaid
flowchart TD
    subgraph Client ["Client Layer (React 18 + Vite)"]
        UI_Catalog["Problem Catalog View"]
        UI_Details["Problem Specification & History"]
        UI_Workspace["Practice Workspace & Draft Editor"]
        UI_Report["Explainable Evaluation Report"]
    end

    subgraph Server ["Server Layer (Node.js + Express)"]
        Router_Prob["/api/problems Router"]
        Router_Att["/api/attempts Router"]
        
        subgraph Domain ["Domain Model Layer"]
            Ent_Prob["Problem"]
            Ent_Att["Attempt State Machine"]
            Ent_Sub["Submission Validator"]
            Ent_Eval["Evaluation & Rubric Feedback"]
        end
        
        subgraph Services ["Service & Evaluation Engine"]
            Svc_Prob["ProblemService"]
            Svc_Att["AttemptService"]
            Svc_Sub["SubmissionService"]
            
            subgraph Evaluators ["IEvaluator Implementations"]
                Eval_Det["DeterministicEvaluator"]
                Eval_AI["GeminiAiEvaluator"]
                Eval_Hyb["HybridEvaluator (Fallback Orchestrator)"]
            end
        end
    end

    subgraph Data ["Data Persistence Layer"]
        MySQL[("MySQL Relational Database")]
        MemStore[("In-Memory Resilient Cache")]
    end

    UI_Catalog -->|GET /api/problems| Router_Prob
    UI_Details -->|GET /api/problems/:idOrSlug| Router_Prob
    UI_Details -->|GET /api/problems/:id/attempts| Router_Prob
    UI_Workspace -->|POST /api/problems/:id/attempts| Router_Prob
    UI_Workspace -->|PUT /api/attempts/:id/draft| Router_Att
    UI_Workspace -->|POST /api/attempts/:id/submit| Router_Att
    UI_Report -->|GET /api/attempts/:id| Router_Att

    Router_Prob --> Svc_Prob
    Router_Prob --> Svc_Att
    Router_Att --> Svc_Att
    Router_Att --> Svc_Sub

    Svc_Sub --> Eval_Hyb
    Eval_Hyb --> Eval_AI
    Eval_Hyb --> Eval_Det

    Svc_Prob --> MySQL
    Svc_Att --> MySQL
    Svc_Sub --> MySQL
    Svc_Prob -.->|Fallback| MemStore
    Svc_Att -.->|Fallback| MemStore
    Svc_Sub -.->|Fallback| MemStore
```

---

## 2. Core Domain Entities & Responsibilities

The domain layer encapsulates business rules independently of any framework or transport protocol:

| Domain Entity | Primary Responsibility | Key Encapsulated Behaviors |
|---|---|---|
| **Problem** | Defines the challenge requirements, constraints, and rubrics. | Validation of difficulty levels, slug immutability, rubric attachments. |
| **Attempt** | Manages the lifecycle of a single practice session for a learner. | Strict state machine transitions (`STARTED` $\to$ `IN_PROGRESS` $\to$ `SUBMITTED` $\to$ `EVALUATING` $\to$ `COMPLETED` / `ABANDONED`), draft auto-saving, terminal state enforcement. |
| **Submission** | Encapsulates candidate design artifacts. | Structural completeness checks, section length thresholds, format categorization (`TEXT_DESIGN`). |
| **Evaluation** | Represents the outcome of the evaluation pipeline. | Aggregated score calculation, summary formulation, overall status tracking (`COMPLETED`, `FAILED`). |
| **EvaluationFeedback** | Represents rubric-dimension feedback. | Grounded evidence quotation, concern identification, actionable suggestions, confidence scoring (0–1). |

---

## 3. Attempt State Machine & Practice Flow

Each practice attempt adheres to a deterministic finite state machine to prevent race conditions or illegal transitions:

```mermaid
stateDiagram-v2
    [*] --> STARTED: POST /api/problems/:id/attempts
    STARTED --> IN_PROGRESS: PUT /api/attempts/:id/draft (saves content)
    IN_PROGRESS --> IN_PROGRESS: PUT /api/attempts/:id/draft (incremental edits)
    IN_PROGRESS --> SUBMITTED: POST /api/attempts/:id/submit
    STARTED --> SUBMITTED: POST /api/attempts/:id/submit (direct submission)
    SUBMITTED --> EVALUATING: Pipeline dispatched
    EVALUATING --> COMPLETED: Evaluation & feedbacks generated
    EVALUATING --> FAILED: Critical pipeline error
    STARTED --> ABANDONED: Mark abandoned
    IN_PROGRESS --> ABANDONED: Mark abandoned
    COMPLETED --> [*]: Immutable (read-only for review)
    FAILED --> [*]: Read-only error state
```

### Lineage Immutability on Retry
When a learner chooses to retry after reviewing an evaluation:
1. `POST /api/problems/:problemId/attempts` is invoked with `{ forceNew: true }`.
2. A new `Attempt` record is created with `attemptNumber = count + 1`.
3. The previous completed attempt remains unmodified in the database with its submitted content, evaluation scores, and feedback timestamps intact.
4. Attempt history queries return all iterations ordered chronologically.

---

## 4. Evaluation Engine: The Hybrid Strategy

Evaluation separates deterministic validation from qualitative reasoning:

```mermaid
sequenceDiagram
    autonumber
    actor Learner as Learner (Browser)
    participant API as /api/attempts/:id/submit
    participant SubSvc as SubmissionService
    participant HybEval as HybridEvaluator
    participant AIEval as GeminiAiEvaluator
    participant DetEval as DeterministicEvaluator
    participant DB as MySQL / Cache

    Learner->>API: Submit Design (4 sections)
    API->>SubSvc: submitAttempt(attemptId, payload)
    SubSvc->>SubSvc: Validate Submission (min length, sections)
    SubSvc->>DB: Persist Submission record
    SubSvc->>HybEval: evaluate(submission, problem)
    
    alt Gemini API Key Available & Online
        HybEval->>AIEval: evaluate(submission, problem)
        AIEval-->>HybEval: Grounded Evaluation (Quotes, Concerns, Suggestions)
    else API Key Missing, Offline, or Quota Exceeded
        HybEval->>DetEval: evaluate(submission, problem)
        DetEval-->>HybEval: Heuristic Rubric Evaluation (Deterministic Quotes)
    end

    HybEval-->>SubSvc: Standardized Evaluation Entity
    SubSvc->>DB: Persist Evaluation & Feedbacks
    SubSvc->>DB: Update Attempt status = COMPLETED
    SubSvc-->>API: Return Evaluation Report
    API-->>Learner: HTTP 201 (Score, Grounded Evidence, Actionable Feedback)
```

---

## 5. Database Schema & Relational Design

The relational model preserves full auditability and parent-child integrity across five tables:

```mermaid
erDiagram
    PROBLEMS ||--o{ ATTEMPTS : "has many"
    PROBLEMS ||--o{ PROBLEM_RUBRICS : "configures"
    ATTEMPTS ||--o{ SUBMISSIONS : "records"
    ATTEMPTS ||--o{ EVALUATIONS : "receives"
    EVALUATIONS ||--o{ EVALUATION_FEEDBACKS : "contains"
    SUBMISSIONS ||--o{ EVALUATIONS : "evaluated by"

    PROBLEMS {
        string id PK
        string slug UK
        string title
        text description
        string difficulty
        string category
        json requirements
        json constraints
    }

    ATTEMPTS {
        string id PK
        string problem_id FK
        string learner_id
        int attempt_number
        string status
        json draft_content
        datetime started_at
        datetime completed_at
    }

    SUBMISSIONS {
        string id PK
        string attempt_id FK
        string format_type
        json content
        datetime submitted_at
    }

    EVALUATIONS {
        string id PK
        string attempt_id FK
        string submission_id FK
        string evaluator_type
        string status
        decimal overall_score
        text summary
        datetime evaluated_at
    }

    EVALUATION_FEEDBACKS {
        string id PK
        string evaluation_id FK
        string criterion
        int score
        text evidence
        text concern
        text suggestion
        decimal confidence
    }
```

---

## 6. Two Simple Change Tests (Assignment Verification)

The assignment PDF poses two architectural challenges to test the extensibility of the design:

### Change Test A: "Today the learner submits text. Later the platform supports a class diagram. How much of your domain model changes?"
- **Impact on Domain Model:** **Near Zero.**
  - The `Submission` entity already models `formatType` (defaults to `SubmissionFormat.TEXT_DESIGN = 'TEXT_DESIGN'`).
  - To support class diagrams (e.g. Mermaid or PlantUML JSON), we simply add `SubmissionFormat.CLASS_DIAGRAM = 'CLASS_DIAGRAM'`.
  - In `ISubmissionValidator`, we implement `DiagramSubmissionValidator` without modifying `Problem`, `Attempt`, `Evaluation`, or `EvaluationFeedback`.
  - The database `submissions` table uses a `JSON` column for `content`, supporting structured AST or diagram nodes with zero schema migrations.

### Change Test B: "Today feedback comes from one evaluator. Later you add a rule-based evaluator or human review. Can you add it without rewriting the practice flow?"
- **Impact on Practice Flow:** **Zero.**
  - All evaluators implement the `IEvaluator` interface (`evaluate(submission, problem)`).
  - `SubmissionService` depends solely on the `IEvaluator` abstraction via dependency injection.
  - Adding a `HumanReviewEvaluator` or `StaticAnalysisEvaluator` simply requires implementing the interface and registering it with `HybridEvaluator` or setting it via configuration.
  - The HTTP routes, attempt state transitions, database persistence, and frontend `EvaluationReport` view remain completely untouched.

---

## 7. Practical Scaling & Future Boundaries

1. **Async Worker Separation:** If AI evaluation latency increases beyond typical HTTP timeouts (e.g. complex multi-agent reviews), the `EVALUATING` state already exists in the `Attempt` state machine. An asynchronous message queue (e.g., BullMQ / Redis) can consume submissions and update status to `COMPLETED` asynchronously, polled by or streamed via Server-Sent Events (SSE) to the frontend.
2. **Resilient Offline Fallback:** When MySQL is unavailable, `db.js` gracefully intercepts errors, allowing the entire application to operate seamlessly using the in-memory cache for demo or testing environments.
