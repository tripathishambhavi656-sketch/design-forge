# Design Forge — Research Note: Low-Level Design Practice & Evaluation

**Author:** Design Forge Engineering  
**Project:** Design Forge — LLD Practice & Evaluation Platform  
**Scope:** Engineering Assignment Research Deliverable (Section 7)

---

## 1. The Learner Problem: Why LLD Practice is Hard

In modern software engineering, Data Structures and Algorithms (DSA) benefit from immediate, automated binary feedback: code either passes unit test suites within time/memory limits or it fails. High-Level Design (HLD) interviews, while open-ended, focus on scalable topologies, databases, message queues, and caching strategies where trade-offs follow established distributed patterns.

**Low-Level Design (LLD) / Object-Oriented Design (OOD)** sits in a challenging middle ground:
1. **Ambiguous Evaluation:** A problem such as *Design a Parking Lot System*, *Elevator Controller*, or *Vending Machine* has dozens of valid implementations. A learner can write 400 lines of Java, Python, or C++ and remain completely uncertain whether their class boundaries, abstraction levels, and coupling adhere to sound object-oriented principles.
2. **The "Reference Solution" Fallacy:** Most online tutorials provide a single "author's solution" presented as the gold standard. When a candidate's design diverges, tutorials fail to answer: *Is my design genuinely flawed, or is it simply a different valid trade-off?*
3. **Absence of Actionable Feedback:** Even in mock interviews, feedback is often vague ("brush up on SOLID principles" or "improve your Strategy pattern") without citing specific evidence from the candidate's actual design.
4. **Lack of Iterative Practice Loops:** Most platforms treat design as a one-time exercise. In real software engineering, design is inherently iterative: you identify architectural weaknesses, refine abstractions, and try again.

---

## 2. Research of Existing Tools & Approaches

To understand the current state of LLD education, we analyzed several popular resources and tools:

| Platform / Approach | Format | Strengths | Critical Gaps |
|---|---|---|---|
| **LeetCode / HackerRank** | DSA code tests | Automated judging; instant feedback | Does not evaluate object-oriented design; only tests runtime input/output correctness. |
| **Educative / Grokking LLD** | Text articles & diagrams | Good explanations of classic problems | Static reading material; no interactive practice; zero feedback on student's custom designs. |
| **GitHub LLD Repositories** | Code samples (Java/C++) | Open source; diverse pattern implementations | Presents one rigid solution; no capability to submit, test, or receive rubric feedback. |
| **Human Peer Mock Interviews** | Live video/whiteboard | Nuanced qualitative feedback | High scheduling friction; expensive; feedback consistency varies widely between interviewers. |
| **Generic LLM Chat (ChatGPT/Claude)** | Free-form chat prompt | Flexible; understands code | Tends to give overly agreeable or generic feedback; lacks standardized rubrics; no attempt persistence or versioned history. |

### Key Gaps Identified:
- **No Grounded Evidence:** Feedback rarely points to direct quotes or specific class declarations in the candidate's design.
- **Binary/Arbitrary Scoring:** Platforms either provide no score at all or a generic "AI score" out of 100 with no explainability.
- **No Lineage Tracking:** No platform tracks the learner's journey from Attempt #1 to Attempt #2 to observe how their architectural choices improved.

---

## 3. Design Forge Product Direction & MVP Scope

Based on this research, **Design Forge** was designed to solve one specific problem well: **provide an explainable, iterative practice loop for LLD candidates.**

### The Core Learner Loop:
$$\text{Choose Problem} \longrightarrow \text{Think \& Design} \longrightarrow \text{Submit} \longrightarrow \text{Get Grounded Feedback} \longrightarrow \text{Review} \longrightarrow \text{Try Again (Retry)}$$

### Core Decisions for the MVP:
1. **Curated Problem Catalog:** 3 classic, high-signal problems representing distinct architectural challenges:
   - *Multi-Floor Parking Lot System* (Object-Oriented Decomposition & Strategy Pattern)
   - *Elevator Dispatching System* (State Management & Request Dispatching)
   - *Automated Vending Machine* (State Pattern & Transactional Integrity)
2. **Structured Text Design Submission:** Rather than requiring 500 lines of boilerplate compilation code or fragile diagramming tools, we ask candidates to structure their design across 4 high-signal dimensions:
   - *Requirements & Assumptions* (scope boundaries, non-goals)
   - *Classes & Responsibilities* (Single Responsibility Principle, data encapsulation)
   - *Relationships & Interfaces* (coupling, cohesion, composition over inheritance)
   - *Design Reasoning & Trade-offs* (pattern justifications, concurrency/extensibility trade-offs)
3. **Hybrid Evaluation Engine:**
   - **Deterministic Layer:** Validates field completeness, minimum content thresholds, state machine transitions, and duplicate submission idempotency.
   - **Explainable Rubric AI Layer:** Evaluates qualitative dimensions with strict structured outputs:
     $$\text{Criterion} \longrightarrow \text{Score} \longrightarrow \text{Evidence Quote} \longrightarrow \text{Identified Concern} \longrightarrow \text{Actionable Recommendation}$$
4. **First-Class Retry & Attempt History:** Learners can review historical scores and feedback, see previous submissions, and trigger clean retries without losing past iterations.
