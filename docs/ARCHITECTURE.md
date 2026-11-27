# Design Forge — Architecture Note

## 1. System Overview

**Design Forge** is structured as a clean, modular monolithic web application tailored for practicing Low-Level Design (LLD). The application separates concerns into three distinct layers:

1. **Client (`client/`)**: Modern Single Page Application (SPA) built with React, Vite, and JavaScript. Provides the learner practice workspace, problem viewer, submission forms, and attempt comparison UI.
2. **Server (`server/`)**: RESTful API service built with Node.js and Express. Handles business logic, domain modeling, submission validation, evaluation orchestration, and history persistence.
3. **Database (MySQL)**: Relational datastore holding problems, user attempts, submissions, evaluation rubrics, and feedback reports.

```text
+-------------------------------------------------------+
|                 Design Forge Client                   |
|               (React + Vite + JavaScript)             |
+-------------------------------------------------------+
                           |
                     HTTP / REST
                           |
+-------------------------------------------------------+
|                 Design Forge Server                   |
|                (Node.js + Express.js)                 |
|  +-------------------------------------------------+  |
|  |                Domain Layer                     |  |
|  | - Problem      - Attempt      - Submission      |  |
|  | - Evaluation   - Rubric       - Feedback        |  |
|  +-------------------------------------------------+  |
|  |                Service Layer                    |  |
|  | - Deterministic Validator                       |  |
|  | - AI Evaluation Engine (Gemini)                 |  |
|  +-------------------------------------------------+  |
+-------------------------------------------------------+
                           |
                       SQL / Pool
                           |
+-------------------------------------------------------+
|                   MySQL Database                      |
+-------------------------------------------------------+
```

## 2. Directory Structure

```text
Design_forge/
├── client/                     # Frontend SPA
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── components/         # Reusable UI components (future milestones)
│   │   ├── services/           # API client layer (future milestones)
│   │   ├── App.jsx             # Root application view
│   │   ├── App.css             # Component styling
│   │   ├── index.css           # Global typography & reset
│   │   └── main.jsx            # Entry point mounting root React DOM
│   ├── index.html              # HTML shell
│   ├── package.json            # Client dependencies and Vite scripts
│   └── vite.config.js          # Vite config with API proxy
├── server/                     # Backend REST API
│   ├── src/
│   │   ├── config/             # Environment and DB config (future milestones)
│   │   ├── controllers/        # Route controllers (future milestones)
│   │   ├── domain/             # Core domain entities & business logic
│   │   ├── routes/             # REST endpoint route handlers
│   │   ├── services/           # Deterministic & AI evaluation services
│   │   └── index.js            # Express server initialization & health route
│   ├── package.json            # Server dependencies and run scripts
│   └── .env.example            # Backend-specific environment variables
├── docs/                       # Architecture & design documentation
│   └── ARCHITECTURE.md         # This document
├── .env.example                # Workspace-level environment variables
├── .gitignore                  # Git ignore rules
├── DEVELOPMENT_LOG.md          # Chronological milestone log
├── package.json                # Monorepo root run scripts
└── README.md                   # Project overview & getting started guide
```

## 3. Important Architecture Decisions

### Why a Monolith?
Per the assignment scope boundaries, LLD practice requires focusing on class responsibilities, interfaces, coupling, cohesion, and explainable feedback. A simple monolithic repository keeps setup friction low, avoids distributed systems complexity, and allows rapid iteration of the domain model.

### Clean Domain Boundaries
The core domain is structured around six key entities:
1. **Problem**: Represents an LLD challenge (title, description, functional requirements, constraints, entity hints).
2. **Attempt**: Encapsulates a learner's progression and multiple submission iterations on a specific problem.
3. **Submission**: The learner's concrete artifacts (textual requirements, class/interface definitions, responsibility breakdown, reasoning).
4. **Rubric**: Multi-dimensional evaluation criteria (e.g. Requirement Coverage, Class Responsibilities, SOLID / Abstraction, Extensibility, Trade-offs).
5. **Evaluation**: Execution of assessment logic combining deterministic checks and AI reasoning.
6. **Feedback**: Structured output indicating scores, evidence from the submission, constructive concerns, and actionable suggestions.

### Deterministic vs. AI Separation
- **Deterministic**: Required field presence, minimum completeness, state transitions (`Draft` → `Submitted` → `Evaluating` → `Evaluated`), and idempotency.
- **AI-Assisted**: Qualitative assessment against the fixed rubric, detecting responsibility leaks, coupling issues, and evaluating learner trade-offs.

## 4. Next Milestones
- **Command 03**: Database schema, MySQL connection pool, and domain model implementation.
- **Command 04**: Curated problem catalogue and learner practice/submission endpoints.
- **Command 05**: Hybrid evaluation engine (deterministic + Gemini AI rubric integration).
- **Command 06**: Interactive frontend workspace, attempt history, and end-to-end verification.
