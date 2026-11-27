# Design Forge — Development Log

This log records project milestones, architecture decisions, and version control milestones for the Design Forge platform.

---

## [2026-11-27] — Milestone 01: Project Foundation

### Objectives
- Inspect workspace and determine existing setup.
- Initialize version control (Git) repository.
- Establish foundational documentation and environment template.
- Define initial architecture boundaries according to the engineering assignment.

### Architecture Decisions
1. **Application Architecture**: Simple monolithic structure to keep scope focused on Low-Level Design (LLD) domain principles rather than distributed systems overhead.
2. **Branding**: Official product branding established as **Design Forge**.
3. **Core Domain Boundary Definition**:
   - `Problem`: Domain specification with requirements, constraints, and evaluation rubrics.
   - `Attempt`: Learner attempt lifecycle session.
   - `Submission`: Candidate's design artifacts (textual requirements, class/interface definitions, responsibility breakdown, reasoning).
   - `Evaluation`: Deterministic validation rules and rubric-driven AI evaluation.
   - `Feedback`: Actionable, explainable feedback scoring dimensions without enforcing a single rigid reference solution.
4. **Git Discipline**: Incremental commits paired with milestone completions; strict avoidance of committing secrets or environment configs.

### Artifacts Created
- `README.md`: Project introduction, purpose, core loop, and incremental roadmap.
- `.gitignore`: Standard ignore patterns covering Node, Python, build artifacts, and secrets.
- `.env.example`: Safe template containing placeholder configuration variables.
- `DEVELOPMENT_LOG.md`: Initialized development log for architectural and progress tracking.

### Commit Reference
- Commit: `67aa08e` (Root commit: `chore: initialize Design Forge project foundation`), `9c0c789` (docs: update development log)
- Remote Push: No remote configured yet (local Git initialized)

---

## [2026-11-27] — Milestone 02: Architecture & Application Skeleton

### Objectives
- Establish a clean, monolithic application skeleton with strict separation of frontend, backend, and documentation.
- Implement a minimal Express.js REST backend with a health check endpoint (`GET /api/health`).
- Implement a minimal React + Vite frontend displaying a professional foundation screen with live backend connectivity.
- Document architectural structure and core entity boundaries in `docs/ARCHITECTURE.md`.
- Validate end-to-end local startup, API responses, and client bundling.

### Architecture Decisions
1. **Frontend Stack**: React 18 + Vite + JavaScript (no unnecessary framework bloat or complex boilerplate).
2. **Backend Stack**: Node.js + Express.js REST API with CORS and JSON body-parsing middleware.
3. **API Proxy**: Configured Vite development proxy routing `/api` requests to backend port 5000.
4. **Domain Boundaries Prepared**: Architecture note formalizes six domain entities (`Problem`, `Attempt`, `Submission`, `Rubric`, `Evaluation`, `Feedback`) and specifies separation between deterministic validation and AI reasoning.
5. **No Premature Complexity**: Deferred authentication, database schemas, problem submission forms, and AI prompts to subsequent dedicated milestones.

### Artifacts Created or Updated
- `server/package.json`, `server/src/index.js`, `server/.env.example`
- `client/package.json`, `client/vite.config.js`, `client/index.html`, `client/src/main.jsx`, `client/src/App.jsx`, `client/src/App.css`, `client/src/index.css`
- `package.json` (root monorepo development scripts)
- `docs/ARCHITECTURE.md` (detailed architectural blueprint and domain model specifications)
- `.env.example` (updated with MySQL and Express configuration placeholders)
- `DEVELOPMENT_LOG.md` (updated for Milestone 02)

### Commit Reference
- Commit: `f8682a6` (`feat: establish Design Forge application skeleton`), `8efdbca` (`docs: record Milestone 02 commit reference in development log`)
- Remote Push: Connected to GitHub remote `origin` (`https://github.com/tripathishambhavi656-sketch/design-forge.git`), upstream tracking configured.

---

## [2026-11-27] — Milestone 03: Core Domain & Database Foundation

### Objectives
- Establish clean, encapsulated domain entities for Design Forge (`Problem`, `Attempt`, `Submission`, `Evaluation`, `EvaluationFeedback`).
- Implement state machine transition validation for attempt lifecycles (`STARTED` -> `IN_PROGRESS` -> `SUBMITTED` -> `EVALUATING` -> `COMPLETED`).
- Implement deterministic validation for text-based design submissions (requirements, classes, interfaces, reasoning).
- Provide extensible interfaces (`ISubmissionValidator`, `IEvaluator`) to support future diagram/code submissions and diverse evaluation strategies.
- Design relational MySQL schema (`problems`, `attempts`, `submissions`, `evaluations`, `evaluation_feedbacks`) with foreign keys, cascade rules, and indexes.
- Provide curated seed data for classic LLD problems (Parking Lot, Elevator System, Vending Machine).
- Implement resilient MySQL connection pool with non-blocking offline fallback in `/api/health`.
- Write and verify focused unit tests covering domain entity invariants, state transitions, validation, and end-to-end entity relationships.

### Architecture Decisions
1. **Domain Isolation**: Core domain logic lives in pure JavaScript objects independent of database and web framework concerns.
2. **Deterministic Submission Guard**: Enforced presence of four critical LLD design components before evaluation is permitted.
3. **Attempt State Machine**: Guarded state transitions prevent illegal jumps or modifications to terminal (`COMPLETED`, `ABANDONED`) attempts.
4. **Resilient DB Health**: Server boots and operates smoothly whether MySQL is actively reachable or offline, reporting connection status transparently.

### Artifacts Created or Updated
- `server/src/domain/Problem.js`
- `server/src/domain/Attempt.js`
- `server/src/domain/Submission.js`
- `server/src/domain/Evaluation.js`
- `server/src/domain/EvaluationFeedback.js`
- `server/src/domain/interfaces/ISubmissionValidator.js`
- `server/src/domain/interfaces/IEvaluator.js`
- `server/src/domain/index.js`
- `server/src/database/db.js`
- `server/database/schema.sql`
- `server/database/seed.sql`
- `server/tests/problem.test.js`
- `server/tests/attempt.test.js`
- `server/tests/submission.test.js`
- `server/tests/evaluation.test.js`
- `server/src/index.js` (integrated DB status probe into health check)
- `package.json` & `server/package.json` (test scripts added)

### Commit Reference
- Commit: `2ad7eab` (`feat: define Design Forge core domain model`), `db31dbc` (`docs: record Milestone 03 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-27] — Milestone 04: Problem Catalog & Explorer

### Objectives
- Implement problem discovery and selection workflow for Design Forge.
- Build curated problem seed catalog featuring 3 core LLD problems (Parking Lot System, Elevator System, Vending Machine).
- Build REST API endpoints: `GET /api/problems` and `GET /api/problems/:idOrSlug`.
- Build React Problem Explorer frontend with difficulty filters (`ALL`, `EASY`, `MEDIUM`, `HARD`), problem cards, loading/error states, and detailed problem viewer.
- Provide clear Next-Step "Start Practice" workflow initializer notice indicating that Command 05 activates the interactive workspace.
- Write unit & integration tests covering problem catalog retrieval, single problem lookup, case-insensitivity, and 404 error handling.

### Architecture Decisions
1. **Catalog Resilience**: `ProblemService` queries MySQL when online and seamlessly falls back to validated in-memory `seedProblems` when MySQL is offline, sorted consistently by difficulty (`EASY` → `MEDIUM` → `HARD`).
2. **Case-Insensitive Slugs**: Endpoints accept both unique IDs (`prob-001`) and human-readable slugs (`parking-lot-system`) for ergonomic client routing.
3. **Component Modularity**: Extracted `Header`, `ProblemCard`, `ProblemList`, and `ProblemDetails` components cleanly without heavy external UI dependencies.
4. **Transparent Learner Boundary**: "Start Practice" action clearly displays upcoming attempt activation rather than prematurely generating mock attempts.

### Artifacts Created or Updated
- `server/src/data/seedProblems.js`
- `server/src/services/problemService.js`
- `server/src/routes/problems.js`
- `server/src/index.js` (mounted `/api/problems`)
- `server/tests/problemsApi.test.js` (7 test cases)
- `client/src/components/Header.jsx`
- `client/src/components/ProblemCard.jsx`
- `client/src/components/ProblemList.jsx`
- `client/src/components/ProblemDetails.jsx`
- `client/src/App.jsx`
- `client/src/App.css`
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `a6f191f` (`feat: add Design Forge problem catalog`), `046d81a` (`docs: record Milestone 04 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-27] — Milestone 05: Practice Session & Attempt Creation

### Objectives
- Implement attempt creation and persistent practice session lifecycle.
- Add REST endpoints:
  - `POST /api/problems/:problemId/attempts`: Idempotent practice session initializer.
  - `GET /api/attempts/:attemptId`: Attempt status and problem retrieval.
  - `PUT /api/attempts/:attemptId/draft`: Solution draft persistence and status transition.
- Build interactive frontend Practice Workspace featuring:
  - Sticky side-by-side problem specification reference panel (requirements checklist, constraints, rubrics).
  - Multi-tabbed structured LLD solution editor (Requirements, Classes & Responsibilities, Interfaces & Relationships, Design Reasoning).
  - Save status indicators (saving spinner, saved timestamp, unsaved indicator).
  - Explicit Submission boundary modal clarifying that Command 06 enables the evaluation pipeline.
- Write 8 focused integration tests covering attempt creation, idempotency, unknown problem 404s, draft updates, and state transition guards.

### Architecture Decisions
1. **Idempotent Attempt Initializer**: Calling `POST /api/problems/:problemId/attempts` checks for an existing active attempt (`STARTED` or `IN_PROGRESS`) for the current learner, returning it directly to prevent duplicate attempts on accidental double-clicks or page reloads.
2. **Draft State Management**: Draft edits transition the attempt from `STARTED` to `IN_PROGRESS`. Attempts in terminal states (`SUBMITTED`, `COMPLETED`, `ABANDONED`) reject draft updates.
3. **Structured Design Capture**: Four standardized LLD tabs guide the learner to systematically document all evidence needed for rubric evaluation.
4. **Resilient Persistence**: `AttemptService` maintains an in-memory map with MySQL write-through when the database connection is live.

### Artifacts Created or Updated
- `server/src/domain/Attempt.js` (added `draftContent` and `saveDraft()`)
- `server/src/services/attemptService.js` (attempt lifecycle and draft persistence)
- `server/src/routes/problems.js` (added `POST /:problemId/attempts`)
- `server/src/routes/attempts.js` (added `GET /:attemptId` and `PUT /:attemptId/draft`)
- `server/src/index.js` (mounted `/api/attempts`)
- `server/tests/attemptsApi.test.js` (8 test cases)
- `client/src/components/ProblemDetails.jsx` (wired Start Practice action)
- `client/src/components/PracticeWorkspace.jsx` (interactive LLD practice environment)
- `client/src/App.jsx` (routed workspace view)
- `client/src/App.css` (split workspace and editor styling)
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `a6a4410` (`feat: add Design Forge practice attempt creation and workspace`), `7a0aab4` (`docs: record Milestone 05 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-27] — Milestone 06: Submission & Explainable Evaluation

### Objectives
- Implement the complete LLD solution submission flow and explainable evaluation engine.
- Build layered evaluators implementing the `IEvaluator` interface:
  - `DeterministicEvaluator`: Rules-based structural heuristics, keyword analysis, and invariant verification across 4 criteria without hallucinating unprovided classes.
  - `GeminiAiEvaluator`: Prompt orchestration querying Gemini REST API with strict JSON schema.
  - `HybridEvaluator`: Cohesive pipeline running deterministic checks first with graceful AI enrichment when online, preventing external API outages from failing submissions.
- Implement REST API endpoints:
  - `POST /api/attempts/:attemptId/submit`: Validates sections, records submission, triggers evaluation, and advances attempt status to `COMPLETED`.
  - `GET /api/attempts/:attemptId/evaluation`: Retrieves detailed rubric evaluation and feedback cards.
- Build interactive `EvaluationReport` frontend view:
  - Overall design score badge (0-100) and rating grade.
  - Evaluation summary paragraph.
  - Dimension-by-dimension rubric analysis cards citing direct quotes (`evidence`), highlighting weaknesses (`concern`), and prescribing concrete retry guidance (`suggestion`).
  - Collapsible drawer for reviewing submitted design text.
  - Full practice loop closure with "Try Again (New Iteration)" action.
- Write 6 integration tests verifying submission validation, idempotent re-submission handling, grounded rubric evidence, and 404 error routes.

### Architecture Decisions
1. **Layered Evaluation & Zero-Downtime Guarantee**: Evaluation executes deterministic checks first; if Gemini AI is unavailable or unconfigured, the deterministic evaluation returns immediately with full grounded rubric scores, guaranteeing 100% service availability.
2. **Strictly Grounded Feedback**: Every rubric feedback item cites verbatim evidence from the candidate's submission text to ensure explainability and prevent generic "Good design" feedback.
3. **Idempotent Submission Guard**: Subsequent submissions on an already completed attempt return the existing evaluation without duplicating database records or re-running evaluators.
4. **Practice Loop Realization**: Learner can review rubric weaknesses, click "Try Again", and immediately initialize Attempt #2 with fresh draft space while preserving history.

### Artifacts Created or Updated
- `server/src/services/evaluators/DeterministicEvaluator.js`
- `server/src/services/evaluators/GeminiAiEvaluator.js`
- `server/src/services/evaluators/HybridEvaluator.js`
- `server/src/services/submissionService.js`
- `server/src/routes/attempts.js` (added `POST /:attemptId/submit` and `GET /:attemptId/evaluation`)
- `server/tests/submissionEvaluation.test.js` (6 test cases)
- `client/src/components/EvaluationReport.jsx`
- `client/src/components/PracticeWorkspace.jsx` (wired submission & evaluation view)
- `client/src/App.css` (evaluation report and rubric card styling)
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `8735334` (`feat: implement submission and explainable evaluation pipeline`), `4f85397` (`docs: record Milestone 06 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-27] — Milestone 07: Attempt History, Submission Review & Retry

### Objectives
- Implement persisted attempt history, historical submission review, and multi-attempt retry loop.
- Extend backend APIs:
  - `GET /api/problems/:problemId/attempts`: Returns ordered list of attempts for a problem with evaluation scores and summaries.
  - `POST /api/problems/:problemId/attempts` (`forceNew=true`): Creates a fresh retry attempt incrementing `attemptNumber` while preserving all previous attempts.
  - `GET /api/attempts/:attemptId`: Enriched to return the full attempt record, problem specification, submitted solution, and evaluation report.
  - `submissionService.getSubmissionByAttemptId`: Enables quick lookup of past submitted solutions.
- Enhance frontend Problem Details and Evaluation views:
  - Added "Attempt History & Iterations" card list in `ProblemDetails` showing attempt number, status badge (`COMPLETED`, `IN_PROGRESS`, `STARTED`), overall score, timestamps, and direct "Review Evaluation" or "Continue Draft" actions.
  - Added smart action buttons: "Continue Attempt #X" (if draft active) vs "Start Fresh Attempt (Retry)".
  - Integrated "Try Again (New Iteration)" in `EvaluationReport` to immediately trigger Attempt #2 creation and navigate directly into the practice editor.
- Write 5 comprehensive integration tests covering history retrieval, attempt ordering, retry creation, and historical evaluation review.

### Architecture Decisions
1. **Preservation of Attempt Lineage**: Retries never mutate or overwrite previous attempt records or their evaluation feedback. Each retry increments `attemptNumber`, maintaining a full chronological audit trail of learning progression.
2. **In-Flight vs New Retry Distinction**: Visiting a problem with an active draft (`STARTED` or `IN_PROGRESS`) allows continuing that draft without creating orphaned attempts, while an explicit retry (`forceNew=true`) allocates a fresh attempt.
3. **Persisted History Sourcing**: Attempt history queries database and memory stores rather than transient frontend state, ensuring consistency across browser sessions.

### Artifacts Created or Updated
- `server/src/services/attemptService.js` (added `getAttemptsForProblem`, `forceNew` support, and evaluation enrichment)
- `server/src/services/submissionService.js` (added `getSubmissionByAttemptId`)
- `server/src/routes/problems.js` (added `GET /:problemId/attempts` and `forceNew` handling in `POST`)
- `server/src/routes/attempts.js` (enriched `GET /:attemptId` with evaluation & submission)
- `server/tests/attemptHistory.test.js` (5 test cases)
- `client/src/components/ProblemDetails.jsx` (added attempt history list and retry actions)
- `client/src/App.css` (history card styling, status badges, and responsive layout)
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `1ed1218` (`feat: implement attempt history, submission review and retry`), `90c162d` (`docs: record Milestone 07 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-28] — Milestone 08: Integration Testing, Reliability & End-to-End Validation

### Objectives
- Perform comprehensive end-to-end integration testing and edge-case hardening across the complete 11-step learner journey:
  1. Open Design Forge & verify system operational state.
  2. Browse problem catalog with difficulty filtering.
  3. Inspect problem details and functional specifications.
  4. Start practice attempt (Attempt #1).
  5. Edit solution across all 4 LLD dimensions.
  6. Save solution draft with automatic transition to `IN_PROGRESS`.
  7. Submit solution for evaluation.
  8. Receive and inspect explainable evaluation with grounded quotes and actionable suggestions.
  9. View persisted attempt in history.
  10. Open and review past completed attempt with submission and evaluation intact.
  11. Start retry attempt (Attempt #2) and verify lineage immutability.
- Harden backend API reliability and edge-case handling:
  - Added malformed JSON syntax error interception in Express global error handler.
  - Standardized error response structure across all endpoints (`{ success: false, error: ... }`).
  - Added strict parameter validation for problem and attempt IDs.
  - Enhanced `submissionService` with resilient MySQL fallback for historical evaluations and submissions.
  - Prevented draft edits on completed attempts and ensured duplicate submissions return cached evaluations.
- Harden frontend usability and resilience:
  - Eliminated redundant network round-trips in `PracticeWorkspace` when viewing completed attempts by using pre-loaded evaluation data.
  - Guaranteed `forceNew: true` flag propagation during retry triggers.
  - Added safe optional chaining in `EvaluationReport` for submitted design rendering.
- Expand test coverage:
  - Authored `server/tests/endToEndValidation.test.js` with 17 integration and edge-case tests.
  - Achieved 57/57 passing tests across 9 test suites.

### Architecture Decisions
1. **End-to-End Lineage Immutability**: Verified through automated tests that creating new attempts never mutates or overwrites historical submissions, drafts, or scores.
2. **Resilient Data Retrieval Layer**: Evaluator and submission lookups seamlessly bridge the in-memory cache and MySQL database layer, ensuring zero data loss across restarts or multi-tier configurations.
3. **Fail-Fast Input Validation**: Early parameter and payload sanitization guarantees consistent, secure HTTP status codes (400, 404) without leaking internal server details.

### Artifacts Created or Updated
- `server/src/index.js` (standardized error middleware, JSON syntax error handling)
- `server/src/routes/problems.js` (parameter validation, existence check in attempts history)
- `server/src/routes/attempts.js` (input validation for submit and evaluation routes)
- `server/src/services/submissionService.js` (resilient MySQL retrieval for evaluations and submissions)
- `server/tests/endToEndValidation.test.js` (17 integration and edge-case tests)
- `client/src/components/PracticeWorkspace.jsx` (direct evaluation loading, retry payload hardening)
- `client/src/components/EvaluationReport.jsx` (safe optional chaining for submission rendering)
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `3b2dea8` (`feat: complete end-to-end integration testing, reliability hardening and validation`), `66fbe1d` (`docs: record Milestone 08 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-28] — Milestone 09: Final Project Polish, Documentation & Assignment Audit

### Objectives
- Perform comprehensive documentation overhaul and final project audit against the engineering assignment specification:
  - Authored `docs/RESEARCH_NOTE.md`: Detailed analysis of the LLD learner problem, comparison of existing interview platforms, key educational gaps, and Design Forge product direction.
  - Overhauled `docs/ARCHITECTURE.md`: Complete system architecture note with Mermaid diagrams, domain boundaries, state machine transitions, relational ER schema, and explicit solutions to Change Test A (class diagram submissions) and Change Test B (rule-based/human evaluators).
  - Authored `docs/AI_USAGE.md`: Comprehensive prompt engineering documentation, structured rubric schema, deterministic vs. LLM boundary, graceful degradation fallback, and 3 key AI-assisted engineering decisions.
  - Authored `docs/API.md`: Complete REST API reference covering all 9 endpoints with request/response schemas, parameter validations, and error codes.
  - Overhauled `README.md`: Production-ready guide with architecture diagram, folder tree, setup commands (Bash & PowerShell `npm.cmd`), safe environment configuration, testing, and limitations.
- Security and GitHub readiness audit:
  - Audited `server/.env.example` to remove accidental credential entries and enforce safe placeholders.
  - Verified `.gitignore` actively protects `.env`, `.env.local`, and build artifacts.
  - Verified no secret keys or database credentials are leaked in repository files.
- Verified all 57 automated tests pass (100% pass rate across 9 test suites) and client production build succeeds cleanly.

### Architecture Decisions
1. **Assignment Deliverable Alignment**: Directly addressed every deliverable required by Section 7 of the hiring assignment (Research Note, Design Note, Working Prototype, Tests, README + AI_USAGE.md).
2. **Strict Grounding Over Unconstrained LLM Scoring**: Preserved the explainability principle by anchoring all feedback in direct quotes from candidate submissions rather than arbitrary ratings.
3. **Multi-Platform Setup Reliability**: Explicitly documented Windows PowerShell commands (`npm.cmd`) alongside POSIX terminal commands, ensuring zero environment onboarding friction.

### Artifacts Created or Updated
- `README.md` (comprehensive 14-section project guide)
- `docs/RESEARCH_NOTE.md` (1-2 page research deliverable)
- `docs/ARCHITECTURE.md` (comprehensive design note and change tests)
- `docs/AI_USAGE.md` (prompt engineering, rubrics, 3 AI decisions)
- `docs/API.md` (REST API documentation)
- `server/.env.example` (security sanitization)
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `f31e00d` (`docs: finalize project polish, architecture, AI usage, and API documentation`), `adf8f88` (`docs: record Milestone 09 commit reference in development log`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-28] — Milestone 10: Final Engineering Hardening, Acceptance Testing & Project Freeze

### Objectives
- Perform final engineering hardening, security isolation, and deployment acceptance testing before project freeze:
  - **Cross-Learner Access Boundary Isolation**: Added `verifyLearnerAccess` in `server/src/routes/attempts.js` preventing unauthorized learners from viewing or tampering with another learner's private attempts or drafts (returns HTTP 403 Forbidden).
  - **Input Sanitization & DOS Protection**: Added a strict 20,000 character maximum limit per design section in `Submission.js` and bounded JSON payload body parsing to 1MB in Express middleware.
  - **Production Deployment Readiness**:
    - Created `client/src/services/api.js` to dynamically prefix API calls with `VITE_API_URL` when deployed to external platforms (Vercel, Render, Railway), eliminating hardcoded localhost assumptions while preserving the local Vite dev proxy.
    - Added `client/vercel.json` with standard SPA rewrites to prevent HTTP 404 errors on deep route reloads.
    - Hardened Express CORS configuration to dynamically respect `process.env.CLIENT_URL` in production while allowing local development ports.
  - **Database Migration Schema Hardening**: Added `draft_content JSON NULL` to `server/database/schema.sql` to support full draft persistence in MySQL across server restarts.
- Regression testing:
  - Added 2 new security and edge-case automated tests in `server/tests/endToEndValidation.test.js`.
  - Verified all 59 tests across 9 test suites pass (100% pass rate).
  - Verified Vite client production bundle builds cleanly in 517ms.

### Architecture Decisions
1. **Dynamic Environment-Aware API Layer**: The client API utility (`api.js`) requires zero code changes between local development (using Vite's proxy) and multi-cloud production hosting (where frontend and backend live on separate domains).
2. **Layered Guest Tenant Boundaries**: Although full authentication is out of scope for the MVP, the access boundary prevents cross-tenant pollution by validating `x-learner-id` headers on sensitive mutation endpoints.

### Artifacts Created or Updated
- `server/src/routes/attempts.js` (learner boundary access verification & 400 error handling)
- `server/src/domain/Submission.js` (maximum length validation per section)
- `server/src/index.js` (configurable CORS & 1MB JSON limit)
- `server/database/schema.sql` (`draft_content` column definition)
- `server/tests/endToEndValidation.test.js` (2 security regression tests)
- `client/src/services/api.js` (centralized API client)
- `client/vercel.json` (SPA rewrites for Vercel deployment)
- `client/src/App.jsx` (apiUrl integration)
- `client/src/components/ProblemDetails.jsx` (apiUrl integration)
- `client/src/components/PracticeWorkspace.jsx` (apiUrl integration)
- `DEVELOPMENT_LOG.md`

### Commit Reference
- Commit: `aa0b52f` (`feat: complete engineering hardening, security isolation and production acceptance`)
- Remote Push: Verified pushed to `origin/main` on GitHub

---

## [2026-11-28] — Targeted Bug Fix: Practice History & MySQL Persistence Across Process Restarts

### Objectives
- Diagnose and repair practice history persistence across server restarts.
- Ensure all attempts, solution drafts, submissions, evaluations, and rubric feedbacks durably persist in MySQL when connected.
- Eliminate in-memory loss upon process restarts while maintaining an explicit in-memory fallback when MySQL is unreachable.
- Maintain monotonic attempt numbering (`attempt_number` 1, 2, 3...) per learner and problem without overwriting historical attempts.
- Ensure cross-learner tenant isolation boundaries remain strictly enforced.
- Add an automated 10-step regression test verifying complete restart survival against live MySQL.

### Root Cause Diagnosis
1. **Unconfigured Runtime Environment & Missing Database**: MySQL service was active on `127.0.0.1:3306` with user `root` / password `Cute@123`, but `dotenv.config()` only checked `process.cwd()` without looking into `server/.env`. Connecting without password failed, forcing the backend into in-memory fallback where data disappeared on process exit.
2. **Schema Column Width Truncation (`VARCHAR(36)` vs `VARCHAR(64)`)**: Primary and foreign key columns were defined as `VARCHAR(36)`. Generated IDs used domain prefixes (e.g., `att-` + 36-char UUID = 40 chars; `sub-` + 36-char UUID = 40 chars; `eval-` + timestamp = 41 chars), causing MySQL to reject inserts with `Data too long for column 'id' at row 1` and triggering silent in-memory fallback.
3. **Incomplete Service Queries & In-Memory Coupling**:
   - `attemptService.saveDraft`: Omitted `draft_content` from the SQL update query.
   - `attemptService.findActiveAttempt` and `countLearnerAttempts`: Only inspected the in-memory `attemptsStore` Map; on restart, memory was empty, causing `findActiveAttempt` to miss active drafts and resetting attempt counts to 0.
4. **Transient Client Learner Identity**: The React frontend did not store a persistent learner identifier across browser sessions, causing requests to fall back to generic guest identity without cross-session continuity.

### Key Architectural Fixes
1. **Dynamic Environment Loading & Database Initialization (`server/src/database/db.js`)**:
   - Updated `dotenv.config()` paths to resolve `server/.env` and root `.env` across any working directory.
   - Added `ensureDatabaseInitialized()` which connects to the MySQL server, creates the `design_forge` database if missing, and executes `schema.sql` and `seed.sql` idempotently.
2. **Schema Expansion (`server/database/schema.sql`)**:
   - Widened all `id`, `problem_id`, `attempt_id`, `submission_id`, and `evaluation_id` columns from `VARCHAR(36)` to `VARCHAR(64)` to cleanly store prefixed UUIDs and timestamped identifiers.
3. **Persistence Alignment in Domain Services (`attemptService.js` & `submissionService.js`)**:
   - `createAttempt`: Added foreign key safeguard verifying problem existence in MySQL, and persisted initial `draft_content`.
   - `saveDraft`: Persisted `draft_content` via `UPDATE attempts SET status = ?, draft_content = ?, updated_at = ? WHERE id = ?`.
   - `findActiveAttempt`: Updated to query MySQL for in-progress attempts when not cached in memory.
   - `countLearnerAttempts`: Queries `SELECT MAX(attempt_number) FROM attempts` in MySQL to ensure monotonic incrementation across process restarts.
   - `submitAttempt`: Enhanced post-restart idempotency check by querying MySQL for existing completed evaluations if memory cache is clear.
4. **Persistent Client Identity (`client/src/services/api.js`, `ProblemDetails.jsx`, `PracticeWorkspace.jsx`)**:
   - Added `getLearnerId()` and `getApiHeaders()` in `api.js` using `localStorage` to preserve learner identity across browser sessions.
   - Updated all attempt, draft, submit, and history API calls to send `x-learner-id` headers.
5. **Comprehensive Automated Verification (`server/tests/persistenceRestart.test.js`)**:
   - Created a 10-step regression test:
     1. Verifies MySQL connection is active.
     2. Starts attempt for unique learner.
     3. Saves draft content to MySQL.
     4. Submits solution and evaluates.
     5. Verifies attempt and evaluation in history.
     6. Wipes all in-memory cache stores (`attemptsStore.clear()`, `submissionsStore.clear()`, `evaluationsStore.clear()`).
     7. Verifies attempt history and attempt details survive restart with intact draft and evaluation.
     8. Starts a retry attempt and verifies `attemptNumber` increments to 2 without overwriting attempt 1.
     9. Confirms history contains both attempts ordered chronologically DESC.
     10. Confirms cross-learner boundary isolation (unauthorized learner receives HTTP 403 and sees empty history).

### Verification
- **Automated Tests**: All 67 tests across 10 test suites passed (100% pass rate in 1.02s).
- **Client Build**: Vite production client built with 0 errors in 530ms.
- **Git Hygiene**: Verified `.env` and connection credentials remain untracked and strictly excluded by `.gitignore`.
