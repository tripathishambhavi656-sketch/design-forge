import React, { useState } from 'react';

const criterionLabels = {
  REQUIREMENT_COVERAGE: {
    title: 'Requirement Understanding & Assumptions',
    icon: '🎯'
  },
  CLASS_RESPONSIBILITIES: {
    title: 'Class Responsibilities & SRP',
    icon: '📦'
  },
  ENCAPSULATION_AND_INTERFACES: {
    title: 'Interfaces, Coupling & Cohesion',
    icon: '🔌'
  },
  EXTENSIBILITY_AND_PATTERNS: {
    title: 'Extensibility & Design Patterns',
    icon: '🧩'
  },
  DESIGN_TRADE_OFFS: {
    title: 'Architectural Trade-offs',
    icon: '⚖️'
  }
};

export default function EvaluationReport({
  problem,
  attempt,
  submission,
  evaluation,
  onRetry,
  onBackToCatalog
}) {
  const [showSubmission, setShowSubmission] = useState(false);

  const overallScore = evaluation.overallScore || 0;
  let scoreGrade = { text: 'Needs Improvement', colorClass: 'grade-low' };
  if (overallScore >= 80) {
    scoreGrade = { text: 'Strong LLD Design', colorClass: 'grade-high' };
  } else if (overallScore >= 65) {
    scoreGrade = { text: 'Competent — Refinements Recommended', colorClass: 'grade-mid' };
  }

  return (
    <div className="evaluation-report-container">
      {/* Top Banner */}
      <div className="report-header-card">
        <div className="report-meta-top">
          <button className="btn-back" onClick={onBackToCatalog}>
            ← Problem Catalog
          </button>
          <span className="evaluator-pill">
            Evaluator: {evaluation.evaluatorType}
          </span>
        </div>

        <div className="report-hero">
          <div className="report-score-block">
            <div className={`score-circle ${scoreGrade.colorClass}`}>
              <span className="score-num">{Math.round(overallScore)}</span>
              <span className="score-total">/100</span>
            </div>
            <div className="score-label-group">
              <span className={`grade-tag ${scoreGrade.colorClass}`}>
                {scoreGrade.text}
              </span>
              <h2 className="report-problem-title">{problem.title}</h2>
              <p className="attempt-info">
                Attempt #{attempt.attemptNumber} · Evaluated at{' '}
                {new Date(evaluation.evaluatedAt || evaluation.createdAt).toLocaleTimeString()}
              </p>
            </div>
          </div>

          <p className="evaluation-summary-text">
            {evaluation.summary}
          </p>
        </div>

        <div className="report-actions-row">
          <button className="btn btn-primary" onClick={onRetry}>
            🔄 Try Again (New Iteration)
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowSubmission(!showSubmission)}
          >
            {showSubmission ? 'Hide Submitted Design' : '📄 Review Submitted Design'}
          </button>
        </div>
      </div>

      {/* Submitted Design Drawer (Collapsible) */}
      {showSubmission && (
        <section className="submitted-design-drawer">
          <h3>Your Submitted Design Solution</h3>
          <div className="drawer-sections">
            <div className="drawer-section">
              <h4>1. Requirements & Assumptions</h4>
              <p>{submission?.content?.requirementsUnderstanding || 'No details submitted for this section.'}</p>
            </div>
            <div className="drawer-section">
              <h4>2. Classes & Responsibilities</h4>
              <p>{submission?.content?.classesAndResponsibilities || 'No details submitted for this section.'}</p>
            </div>
            <div className="drawer-section">
              <h4>3. Relationships & Interfaces</h4>
              <p>{submission?.content?.relationshipsAndInterfaces || 'No details submitted for this section.'}</p>
            </div>
            <div className="drawer-section">
              <h4>4. Design Reasoning & Trade-offs</h4>
              <p>{submission?.content?.designReasoning || 'No details submitted for this section.'}</p>
            </div>
          </div>
        </section>
      )}

      {/* Grounded Rubric Criteria Grid */}
      <section className="rubric-feedback-section">
        <h3 className="section-heading">Detailed Dimension-by-Dimension Analysis</h3>
        <p className="section-subheading">
          All feedback is grounded in direct quotes from your submitted design text.
        </p>

        <div className="feedback-cards-grid">
          {evaluation.feedbacks?.map((item, idx) => {
            const meta = criterionLabels[item.criterion] || {
              title: item.criterion.replace(/_/g, ' '),
              icon: '📋'
            };

            const itemScoreClass =
              item.score >= 80 ? 'score-high' : item.score >= 60 ? 'score-mid' : 'score-low';

            return (
              <article key={idx} className="feedback-card">
                <div className="feedback-card-header">
                  <div className="criterion-title-group">
                    <span className="criterion-icon">{meta.icon}</span>
                    <h4>{meta.title}</h4>
                  </div>
                  <span className={`dimension-score ${itemScoreClass}`}>
                    {item.score}/100
                  </span>
                </div>

                <div className="feedback-content-block evidence-block">
                  <span className="block-label">Evidence Cited From Solution:</span>
                  <blockquote className="evidence-quote">
                    "{item.evidence}"
                  </blockquote>
                </div>

                {item.concern && (
                  <div className="feedback-content-block concern-block">
                    <span className="block-label">Identified Weakness / Area for Growth:</span>
                    <p>{item.concern}</p>
                  </div>
                )}

                <div className="feedback-content-block suggestion-block">
                  <span className="block-label">Actionable Recommendation for Retry:</span>
                  <p>{item.suggestion}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Practice Loop Next Steps */}
      <div className="practice-loop-banner">
        <div className="loop-icon">💡</div>
        <div className="loop-text">
          <h4>Complete the Practice Loop</h4>
          <p>
            Low-Level Design improves through repetition. Review the suggestions above,
            adjust your class boundaries and interface abstractions, and start a revised attempt.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onRetry}>
          Start Next Attempt →
        </button>
      </div>
    </div>
  );
}
