# Design Forge

**Design Forge** is a focused Low-Level Design (LLD) practice and evaluation platform. It is engineered to help software engineers transition from theoretical object-oriented principles to iterative, grounded design craftsmanship.

The platform provides a guided practice loop: candidates analyze domain requirements, model abstractions, assign single-responsibility duties, submit structured solutions, and receive explainable, rubric-based feedback with cited evidence and retry progression.

---

## 1. The Core Learner Journey

$$\text{Choose Problem} \longrightarrow \text{Think \& Design} \longrightarrow \text{Submit} \longrightarrow \text{Get Grounded Feedback} \longrightarrow \text{Review} \longrightarrow \text{Try Again (Retry)}$$

Unlike algorithmic coding platforms that rely on binary unit test passes, or High-Level Design interviews that focus on distributed infrastructure, Low-Level Design evaluates **class boundaries, responsibilities, interfaces, coupling, and architectural trade-offs**. Design Forge provides automated, explainable feedback grounded in direct quotes from the learner's design text.

---

## 2. Key Features

- **Curated LLD Problem Catalog:** High-signal challenges with functional requirements, scope boundaries, and evaluation rubrics:
  - *Multi-Floor Parking Lot System* (Object-Oriented Decomposition & Strategy Pattern)
  - *Elevator Dispatching System* (State Pattern & Request Dispatching)
  - *Automated Vending Machine* (State Management & Transaction Integrity)
- **Interactive Practice Workspace:**
  - 4-dimension structured design submission: Requirements & Assumptions, Classes & Responsibilities, Relationships & Interfaces, and Architectural Trade-offs.
  - Auto-saving draft editor with live status indicators (`Saved`, `Saving...`, `Unsaved changes`).
- **Explainable Hybrid Evaluation Engine:**
  - **Deterministic Validation:** Structural pre-checks, minimum length validation, state machine transitions, and duplicate submission idempotency.
  - **Grounded Rubric AI Evaluation:** Deep semantic analysis using Google Gemini (`gemini-2.5-flash`), strictly formatted as:
    $$\text{Criterion} \longrightarrow \text{Score} \longrightarrow \text{Evidence Quote} \longrightarrow \text{Identified Concern} \longrightarrow \text{Actionable Suggestion}$$
  - **Graceful Fallback:** Seamlessly degrades to heuristic deterministic evaluation if the LLM service is offline or unconfigured, preventing user disruption.
- **Attempt History & Lineage Immutability:**
  - Tracks learner progression across multiple attempts (`Attempt #1`, `Attempt #2`).
  - Retries allocate fresh numbered attempts without overwriting historical submissions, scores, or timestamps.
  - One-click review of past submissions and evaluation reports.

---

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite 5, JavaScript (ES2022), CSS3 (Modern Flexbox/Grid, Dark Slate Palette) |
| **Backend** | Node.js (v18+), Express.js, CORS, Dotenv |
| **Database** | MySQL (with resilient connection pooling via `mysql2/promise` and automatic in-memory fallback) |
| **AI Evaluation** | Google Gemini API (`gemini-2.5-flash`) via structured REST JSON prompting |
| **Testing** | Node.js Native Test Runner (`node:test`, `node:assert`), 57 integration and unit tests |

---

## 4. System Architecture

```mermaid
flowchart LR
    subgraph Client ["Frontend (React 18 + Vite)"]
        UI_Catalog["Problem Catalog"]
        UI_Workspace["Practice Workspace"]
        UI_Report["Evaluation Report"]
        UI_History["Attempt History"]
    end

    subgraph Server ["Backend (Node.js + Express)"]
        API_Gateway["Express API Gateway (:5000)"]
        State_Machine["Attempt State Machine"]
        
        subgraph Engine ["Evaluation Engine"]
            Hybrid["HybridEvaluator"]
            AI["GeminiAiEvaluator"]
            Deterministic["DeterministicEvaluator"]
        end
    end

    subgraph Persistence ["Persistence Layer"]
        MySQL[("MySQL Relational DB")]
        MemoryCache[("In-Memory Resilient Cache")]
    end

    Client -->|REST API calls| API_Gateway
    API_Gateway --> State_Machine
    API_Gateway --> Engine
    Hybrid --> AI
    Hybrid -.->|Fallback| Deterministic
    API_Gateway --> MySQL
    API_Gateway -.->|Offline Fallback| MemoryCache
```

---

## 5. Folder Structure

```text
Design_forge/
├── client/                     # Frontend SPA (React + Vite)
│   ├── public/                 # Static assets & icons
│   ├── src/
│   │   ├── components/         # ProblemList, ProblemDetails, PracticeWorkspace, EvaluationReport
│   │   ├── App.jsx             # Main application orchestrator & view state
│   │   ├── App.css             # Component styling & responsive layouts
│   │   └── main.jsx            # React root mount
│   ├── package.json            # Client scripts and dependencies
│   └── vite.config.js          # Vite config with backend proxy (/api -> :5000)
├── server/                     # Backend REST API (Node.js + Express)
│   ├── database/               # Relational database scripts
│   │   ├── schema.sql          # 5-table schema with constraints & foreign keys
│   │   └── seed.sql            # Initial problem statements & rubric definitions
│   ├── src/
│   │   ├── data/               # Seed problem definitions & catalog data
│   │   ├── database/           # Resilient connection pool (`db.js`)
│   │   ├── domain/             # Problem, Attempt, Submission, Evaluation, Feedback entities
│   │   ├── routes/             # `/api/problems` and `/api/attempts` routes
│   │   ├── services/           # ProblemService, AttemptService, SubmissionService, Evaluators
│   │   └── index.js            # Express application bootstrap & error handlers
│   ├── tests/                  # 9 test suites (57 automated tests)
│   ├── package.json            # Server scripts and dependencies
│   └── .env.example            # Safe backend environment variables template
├── docs/                       # Project Documentation
│   ├── ARCHITECTURE.md         # System design, domain models, and change tests
│   ├── AI_USAGE.md             # Prompt engineering, rubrics, and 3-5 AI decisions
│   ├── API.md                  # Complete REST endpoint specifications & examples
│   └── RESEARCH_NOTE.md        # Problem statement analysis, gaps, and product direction
├── .env.example                # Safe root environment variable template
├── .gitignore                  # Git ignore rules for node_modules, build artifacts, secrets
├── DEVELOPMENT_LOG.md          # Chronological milestone log with commit hashes
├── package.json                # Monorepo root run scripts
└── README.md                   # This comprehensive guide
```

---

## 6. Prerequisites

- **Node.js**: v18.0.0 or higher ([Download Node.js](https://nodejs.org/))
- **npm**: v9.0.0 or higher
- **MySQL Server** *(Optional)*: v8.0 or higher (Design Forge runs seamlessly in-memory if MySQL is offline)
- **Git**

---

## 7. Installation & Setup

Clone the repository and install dependencies for both the server and client:

### Standard Terminals (Bash / Zsh / Linux / macOS):
```bash
# 1. Clone repository
git clone https://github.com/tripathishambhavi656-sketch/design-forge.git
cd design-forge

# 2. Install server dependencies
cd server
npm install
cd ..

# 3. Install client dependencies
cd client
npm install
cd ..
```

### Windows (PowerShell):
On Windows PowerShell, use `npm.cmd` if PowerShell execution policy restricts `.ps1` scripts:
```powershell
# 1. Clone repository
git clone https://github.com/tripathishambhavi656-sketch/design-forge.git
cd design-forge

# 2. Install server dependencies
cd server
npm.cmd install
cd ..

# 3. Install client dependencies
cd client
npm.cmd install
cd ..
```

---

## 8. Environment Configuration

Copy the example environment file:
```bash
cp .env.example server/.env
```
*(On Windows PowerShell: `Copy-Item .env.example server/.env`)*

Configure your `server/.env` parameters:
```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Database Configuration (MySQL)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password_here
DB_NAME=design_forge

# AI Evaluation Configuration (Google Gemini)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

> **Note:** If `GEMINI_API_KEY` is not provided or remains as `your_gemini_api_key_here`, the application automatically falls back to deterministic heuristic evaluation with zero downtime.

---

## 9. Database Setup (Optional)

If using MySQL, create the database and apply schema and seed data:

```bash
# Log in to MySQL and execute:
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS design_forge;"
mysql -u root -p design_forge < server/database/schema.sql
mysql -u root -p design_forge < server/database/seed.sql
```

> **Resilient Offline Mode:** If MySQL is not running, the application will display a database offline notification on `/api/health` and automatically use its in-memory store for problem retrieval, draft saving, submissions, evaluations, and attempt history.

---

## 10. Running the Application

### 1. Start the Backend API Server:
```bash
# From the project root
npm run server
# Or on Windows PowerShell:
npm.cmd run server
```
*The Express server starts on `http://localhost:5000`.*  
*Verify health at: `http://localhost:5000/api/health`.*

### 2. Start the Frontend Client:
In a separate terminal window:
```bash
# From the project root
npm run client
# Or on Windows PowerShell:
npm.cmd run client
```
*Vite dev server starts on `http://localhost:5173` with automatic API proxy to port 5000.*

Open your browser and navigate to **`http://localhost:5173`**.

---

## 11. API Endpoints Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Health check, server uptime, and database connection status. |
| `GET` | `/api/problems` | List all curated LLD problems with requirements count and difficulty. |
| `GET` | `/api/problems/:idOrSlug` | Detailed problem specifications, functional requirements, and rubrics. |
| `GET` | `/api/problems/:id/attempts` | Full attempt history for a problem and learner, ordered chronologically. |
| `POST` | `/api/problems/:id/attempts` | Start practice attempt or resume active draft; supports `forceNew: true` for retries. |
| `GET` | `/api/attempts/:attemptId` | Retrieve attempt state, problem definition, draft content, and evaluation. |
| `PUT` | `/api/attempts/:attemptId/draft` | Auto-save candidate solution draft across the 4 LLD dimensions. |
| `POST` | `/api/attempts/:attemptId/submit` | Validate submission, trigger hybrid evaluation, and mark attempt completed. |
| `GET` | `/api/attempts/:attemptId/evaluation` | Retrieve rubric feedback cards, grounded quotes, and actionable suggestions. |

*For complete request/response schemas and examples, refer to [docs/API.md](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/docs/API.md).*

---

## 12. Testing & Quality Assurance

Design Forge includes **57 automated tests across 9 test suites** covering domain entities, state machine transitions, REST controllers, idempotency, retry lineage immutability, and edge cases.

To execute the full test suite:
```bash
# Standard terminal:
npm test --prefix server

# Windows PowerShell:
npm.cmd test --prefix server
```

### Production Build Verification:
```bash
# Standard terminal:
npm run build --prefix client

# Windows PowerShell:
npm.cmd run build --prefix client
```

---

## 13. Documentation Deliverables

Detailed engineering documentation is located in the `docs/` directory:
- [docs/RESEARCH_NOTE.md](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/docs/RESEARCH_NOTE.md): Analysis of the LLD learner problem, comparison of existing platforms, key gaps, and product direction.
- [docs/ARCHITECTURE.md](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/docs/ARCHITECTURE.md): Detailed architectural design note, domain model responsibilities, state machine, relational ER schema, and responses to the two change tests.
- [docs/AI_USAGE.md](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/docs/AI_USAGE.md): Prompt engineering methodology, fixed rubric schema, deterministic vs. LLM boundary, fallback mechanisms, and 3 key AI-assisted engineering decisions.
- [docs/API.md](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/docs/API.md): Comprehensive REST API contract with request/response payloads, headers, and error codes.
- [DEVELOPMENT_LOG.md](file:///c:/Users/tripa/OneDrive/Desktop/Design_forge/DEVELOPMENT_LOG.md): Full milestone log recording chronological progression, architecture decisions, test results, and verified Git commit hashes.

---

## 14. Known Limitations & Future Improvements

1. **Class Diagram Submission:** While the domain model (`Submission.formatType`) is explicitly architected to support diagrams without breaking changes (Change Test A), the current UI input is focused on structured text design. Future iterations could add a Mermaid.js visual class diagram editor.
2. **Asynchronous Evaluation Queue:** For high-throughput production environments with high LLM latency, the `EVALUATING` attempt state can be backed by an asynchronous BullMQ / Redis message broker.
3. **User Authentication:** Currently, learner sessions are tracked using a client identifier (`guest_learner` or `x-learner-id`). A production deployment would integrate standard JWT or OAuth2 authentication.

---

*Design Forge — Built for practical, iterative software design craftsmanship.*
