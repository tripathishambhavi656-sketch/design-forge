# Design Forge

Design Forge is a focused Low-Level Design (LLD) practice platform built to help software engineers practice object-oriented design and domain modeling, submit solutions, and receive explainable, actionable feedback.

## Overview

Low-Level Design (LLD) practice is often easy to start but difficult to evaluate. Learners can design a Parking Lot, Elevator System, or Vending Machine and still wonder whether their class responsibilities, interfaces, coupling, and trade-offs are sound. Design Forge closes this loop by providing a structured practice environment and an evaluation engine that combines deterministic checks with nuanced AI-assisted feedback.

## Core Practice Loop

```text
Choose Problem → Think & Design → Submit Solution → Get Structured Feedback → Review → Try Again
```

## Key Capabilities (Target MVP)

- **Curated LLD Problems:** Focused problem statements with clear functional requirements, constraints, and domain scope.
- **Structured Practice & Submission:** Guided submission workflow capturing assumptions, class responsibilities, interface definitions, and reasoning.
- **Hybrid Evaluation Engine:**
  - **Deterministic Checks:** Validation of required components, structural constraints, and completeness.
  - **Rubric-Based AI Reasoning:** Objective assessment against core LLD dimensions (responsibilities, SOLID principles, encapsulation, extensibility, and trade-offs).
- **Attempt History & Progression:** Versioned submission tracking allowing learners to observe how their design decisions evolve across retries.
- **Clean Domain Modeling:** Explicit domain boundaries separating problem definition, attempt lifecycle, submission data, rubric configuration, and feedback generation.

## Project Structure & Roadmap

Development is carried out incrementally following structured commands:
- **Phase 1: Project Foundation & Baseline Configuration** (Current)
- **Phase 2: Domain Design & Data Models**
- **Phase 3: Core Practice & Submission Engine**
- **Phase 4: Hybrid Evaluation & Feedback Pipeline**
- **Phase 5: Practice Interface & Attempt History**
- **Phase 6: Verification, End-to-End Testing & Documentation**

## Getting Started

### Prerequisites
- Node.js (v18+) or Python (v3.10+) depending on sub-service configuration
- Git

### Environment Setup
Copy the example environment configuration:
```bash
cp .env.example .env
```
Configure any required API keys and runtime parameters in `.env`.

---
*Built with care for practical, iterative software design craftsmanship.*
