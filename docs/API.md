# Design Forge — REST API Reference Documentation

**Base URL:** `http://localhost:5000/api`  
**Headers:**
- `Content-Type: application/json` (for POST/PUT requests)
- `x-learner-id: <string>` (optional, defaults to `guest_learner`)

---

## 1. System Health

### `GET /api/health`
Checks server health, uptime, and database connectivity.

**Response (HTTP 200 OK):**
```json
{
  "status": "ok",
  "service": "Design Forge API",
  "version": "1.0.0",
  "uptime": 142.5,
  "database": {
    "status": "connected",
    "message": "Successfully connected to MySQL database \"design_forge\" on localhost:3306."
  },
  "timestamp": "2026-11-28T00:00:00.000Z"
}
```

---

## 2. Problem Catalog

### `GET /api/problems`
Retrieves all curated Low-Level Design problems.

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "id": "prob-003",
      "slug": "vending-machine",
      "title": "Design an Automated Vending Machine",
      "description": "Design a classic automated vending machine supporting inventory management, multiple payment types, change calculation, and state-driven transaction flows.",
      "difficulty": "EASY",
      "category": "OBJECT_ORIENTED_DESIGN",
      "requirementsCount": 6
    },
    {
      "id": "prob-001",
      "slug": "parking-lot-system",
      "title": "Design a Multi-Floor Parking Lot System",
      "description": "Design an automated multi-level parking lot system supporting different vehicle types, automated spot assignment, dynamic hourly fee calculation, and concurrent entry/exit gates.",
      "difficulty": "MEDIUM",
      "category": "OBJECT_ORIENTED_DESIGN",
      "requirementsCount": 6
    },
    {
      "id": "prob-002",
      "slug": "elevator-control-system",
      "title": "Design an Elevator Dispatching System",
      "description": "Design an object-oriented elevator system for an N-floor commercial building managing multiple elevator cars with intelligent request dispatching and status monitoring.",
      "difficulty": "HARD",
      "category": "STATE_MANAGEMENT",
      "requirementsCount": 5
    }
  ]
}
```

---

### `GET /api/problems/:idOrSlug`
Retrieves detailed specifications, functional requirements, constraints, and rubrics for a problem by its ID or URL slug.

**Parameters:**
- `idOrSlug` (path param, required): Unique problem ID (e.g. `prob-001`) or slug (e.g. `parking-lot-system`).

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "prob-001",
    "slug": "parking-lot-system",
    "title": "Design a Multi-Floor Parking Lot System",
    "description": "Design an automated multi-level parking lot system...",
    "difficulty": "MEDIUM",
    "category": "OBJECT_ORIENTED_DESIGN",
    "requirements": [
      "Support multiple vehicle types: Motorcycle, Compact Car, Large SUV/Van, Electric Car, and Heavy Truck.",
      "Support specialized parking spot types matching vehicle categories...",
      "Automatically allocate the nearest available spot upon vehicle entry...",
      "Issue an entry ticket containing ticket ID, vehicle registration plate, assigned spot ID...",
      "Process payment at exit gates calculating hourly parking fees...",
      "Provide real-time capacity monitoring and display boards..."
    ],
    "constraints": [
      "Concurrency: Multiple vehicles entering concurrently must not be allocated the same spot.",
      "Extensibility: Adding new vehicle types must adhere to Open/Closed Principle.",
      "Scale: Must cleanly handle multi-floor layouts (e.g. 5 floors with 100 spots each)."
    ],
    "evaluationRubrics": [
      { "criterion": "REQUIREMENT_COVERAGE", "description": "Covers vehicle types, spots, ticket lifecycle, and exit billing." },
      { "criterion": "CLASS_RESPONSIBILITIES", "description": "Clear Single Responsibility Principle across ParkingLot, Floor, Spot, Ticket." },
      { "criterion": "COUPLING_AND_COHESION", "description": "Decoupled parking strategy (Strategy pattern)." },
      { "criterion": "EXTENSIBILITY_AND_PATTERNS", "description": "Sensible abstraction of Vehicle hierarchy and PricingStrategy." }
    ]
  }
}
```

**Error (HTTP 404 Not Found):**
```json
{
  "success": false,
  "error": "Problem with identifier \"invalid-problem\" was not found."
}
```

---

## 3. Practice Attempts & History

### `GET /api/problems/:problemId/attempts`
Retrieves attempt history for a given problem and learner, ordered by attempt number descending (latest first).

**Parameters:**
- `problemId` (path param, required): Canonical problem ID or slug.
- `learnerId` (query param or `x-learner-id` header, optional): Learner identifier.

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "count": 2,
  "data": [
    {
      "id": "att-2b74f0c9-9401-4467-bc5b-df92c4e3b123",
      "problemId": "prob-001",
      "learnerId": "guest_learner",
      "attemptNumber": 2,
      "status": "STARTED",
      "startedAt": "2026-11-28T00:15:00.000Z",
      "completedAt": null,
      "evaluation": null
    },
    {
      "id": "att-1a63e9b8-8390-4356-ab4a-ce81b3d2a012",
      "problemId": "prob-001",
      "learnerId": "guest_learner",
      "attemptNumber": 1,
      "status": "COMPLETED",
      "startedAt": "2026-11-28T00:00:00.000Z",
      "completedAt": "2026-11-28T00:05:00.000Z",
      "evaluation": {
        "overallScore": 85,
        "status": "COMPLETED",
        "summary": "Clean separation of ParkingLot and Floor abstractions with solid Strategy pattern usage.",
        "evaluatedAt": "2026-11-28T00:05:00.000Z"
      }
    }
  ]
}
```

---

### `POST /api/problems/:problemId/attempts`
Starts a new practice attempt or retrieves an existing active draft. Supports explicit retry creation via `forceNew: true`.

**Request Body:**
```json
{
  "forceNew": true,
  "learnerId": "guest_learner"
}
```

**Response (HTTP 201 Created or HTTP 200 OK):**
```json
{
  "success": true,
  "isNew": true,
  "message": "New practice session started successfully.",
  "data": {
    "id": "att-2b74f0c9-9401-4467-bc5b-df92c4e3b123",
    "problemId": "prob-001",
    "learnerId": "guest_learner",
    "attemptNumber": 2,
    "status": "STARTED",
    "draftContent": {
      "requirementsUnderstanding": "",
      "classesAndResponsibilities": "",
      "relationshipsAndInterfaces": "",
      "designReasoning": ""
    },
    "startedAt": "2026-11-28T00:15:00.000Z"
  },
  "problem": { ... }
}
```

---

### `GET /api/attempts/:attemptId`
Retrieves practice attempt details, including the associated problem definition, saved draft, submitted content, and evaluation report (if completed).

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "att-1a63e9b8-8390-4356-ab4a-ce81b3d2a012",
    "problemId": "prob-001",
    "learnerId": "guest_learner",
    "attemptNumber": 1,
    "status": "COMPLETED",
    "startedAt": "2026-11-28T00:00:00.000Z",
    "completedAt": "2026-11-28T00:05:00.000Z"
  },
  "problem": { ... },
  "evaluation": { ... },
  "submission": { ... }
}
```

---

### `PUT /api/attempts/:attemptId/draft`
Saves or updates the learner's in-progress solution draft. Advances state to `IN_PROGRESS`.

**Request Body:**
```json
{
  "draftContent": {
    "requirementsUnderstanding": "Multi-floor parking lot with capacity for 500 vehicles across 5 levels...",
    "classesAndResponsibilities": "ParkingLot (orchestrator), Floor (spot matrices), Spot (occupancy)...",
    "relationshipsAndInterfaces": "IParkingStrategy interface implemented by NearestFirstStrategy...",
    "designReasoning": "Strategy pattern used to adhere to OCP for allocation algorithms..."
  }
}
```

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "message": "Practice draft saved successfully.",
  "data": {
    "id": "att-2b74f0c9-9401-4467-bc5b-df92c4e3b123",
    "status": "IN_PROGRESS",
    "draftContent": { ... }
  }
}
```

**Error (HTTP 400 Bad Request):**
```json
{
  "success": false,
  "error": "Cannot save draft for attempt in status COMPLETED. Drafts can only be modified for active attempts."
}
```

---

## 4. Submission & Evaluation

### `POST /api/attempts/:attemptId/submit`
Submits the candidate's design solution and triggers the explainable evaluation pipeline.

**Request Body:**
```json
{
  "content": {
    "requirementsUnderstanding": "Detailed requirements and assumptions (min 20 characters)...",
    "classesAndResponsibilities": "Primary domain entities and single responsibility duties...",
    "relationshipsAndInterfaces": "Class hierarchies, composition, and interface abstractions...",
    "designReasoning": "Pattern choices and architectural trade-offs explained..."
  }
}
```

**Response (HTTP 201 Created):**
```json
{
  "success": true,
  "isDuplicate": false,
  "message": "Solution submitted and evaluated successfully.",
  "data": {
    "attempt": {
      "id": "att-1a63e9b8-8390-4356-ab4a-ce81b3d2a012",
      "status": "COMPLETED",
      "completedAt": "2026-11-28T00:05:00.000Z"
    },
    "submission": {
      "id": "sub-987abc-...",
      "formatType": "TEXT_DESIGN",
      "submittedAt": "2026-11-28T00:05:00.000Z"
    },
    "evaluation": {
      "id": "eval-123xyz-...",
      "evaluatorType": "HYBRID",
      "status": "COMPLETED",
      "overallScore": 85,
      "summary": "Solid object-oriented design with well-defined single-responsibility duties and pluggable allocation strategy.",
      "evaluatedAt": "2026-11-28T00:05:00.000Z",
      "feedbacks": [
        {
          "criterion": "REQUIREMENT_COVERAGE",
          "score": 90,
          "evidence": "Multi-floor parking lot with capacity for 500 vehicles across 5 levels...",
          "concern": null,
          "suggestion": "Explicitly define ticket validation and duration calculation edge cases.",
          "confidence": 0.95
        },
        {
          "criterion": "CLASS_RESPONSIBILITIES",
          "score": 85,
          "evidence": "ParkingLot manages floors and entry/exit terminals. Floor tracks spot occupancy.",
          "concern": "Ensure payment logic is not tightly coupled to ParkingLot orchestrator.",
          "suggestion": "Extract an independent PaymentService to handle billing calculations and receipt generation.",
          "confidence": 0.92
        }
      ]
    }
  }
}
```

**Idempotency (HTTP 200 OK):**
If resubmitted on an already completed attempt, returns `isDuplicate: true` and the existing evaluation without re-evaluating.

---

### `GET /api/attempts/:attemptId/evaluation`
Retrieves the evaluation report and rubric feedbacks for a submitted attempt.

**Response (HTTP 200 OK):**
```json
{
  "success": true,
  "data": {
    "id": "eval-123xyz-...",
    "evaluatorType": "HYBRID",
    "status": "COMPLETED",
    "overallScore": 85,
    "summary": "...",
    "feedbacks": [ ... ]
  }
}
```
