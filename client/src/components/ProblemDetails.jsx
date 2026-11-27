import React, { useState, useEffect } from 'react';

const difficultyColors = {
  EASY: 'badge-easy',
  MEDIUM: 'badge-medium',
  HARD: 'badge-hard'
};

export default function ProblemDetails({ problemIdOrSlug, onBack }) {
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [practiceNotice, setPracticeNotice] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/problems/${problemIdOrSlug}`)
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load problem (${res.status})`);
        }
        return res.json();
      })
      .then((json) => {
        if (json.success && json.data) {
          setProblem(json.data);
        } else {
          throw new Error(json.error || 'Problem details unavailable');
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [problemIdOrSlug]);

  if (loading) {
    return (
      <div className="details-container">
        <button className="btn-back" onClick={onBack}>← Back to Catalog</button>
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading problem specification...</p>
        </div>
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="details-container">
        <button className="btn-back" onClick={onBack}>← Back to Catalog</button>
        <div className="error-card">
          <h3>Failed to load problem</h3>
          <p>{error || 'Problem could not be retrieved.'}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="details-container">
      <div className="details-header-nav">
        <button className="btn-back" onClick={onBack}>
          ← Back to Problem Catalog
        </button>
      </div>

      <article className="problem-sheet">
        <div className="problem-sheet-header">
          <div className="meta-tags">
            <span className={`badge ${difficultyColors[problem.difficulty] || 'badge-medium'}`}>
              {problem.difficulty}
            </span>
            <span className="category-pill">{problem.category?.replace(/_/g, ' ')}</span>
          </div>
          <h2 className="details-title">{problem.title}</h2>
          <p className="details-lead">{problem.description}</p>
        </div>

        <section className="details-section">
          <h3 className="section-title">
            <span className="icon">📋</span> Functional Requirements
          </h3>
          <ul className="requirements-list">
            {problem.requirements?.map((req, idx) => (
              <li key={idx} className="requirement-item">
                <span className="check-icon">✓</span>
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </section>

        {problem.constraints && problem.constraints.length > 0 && (
          <section className="details-section">
            <h3 className="section-title">
              <span className="icon">⚙️</span> Constraints & Scope Boundaries
            </h3>
            <ul className="constraints-list">
              {problem.constraints.map((c, idx) => (
                <li key={idx} className="constraint-item">
                  <span className="bullet">▸</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {problem.evaluationRubrics && problem.evaluationRubrics.length > 0 && (
          <section className="details-section">
            <h3 className="section-title">
              <span className="icon">⚖️</span> Evaluation Rubrics
            </h3>
            <div className="rubrics-grid">
              {problem.evaluationRubrics.map((r, idx) => (
                <div key={idx} className="rubric-pill">
                  <strong>{typeof r === 'string' ? r : r.criterion}</strong>
                  {r.description && <p>{r.description}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="cta-container">
          <div className="cta-action-row">
            <button
              className="btn btn-primary btn-large"
              onClick={() => setPracticeNotice(true)}
            >
              Start Practice Session →
            </button>
            <span className="cta-hint">
              Free-form design submission with structured rubric feedback
            </span>
          </div>

          {practiceNotice && (
            <div className="practice-notice-banner">
              <div className="notice-icon">🔨</div>
              <div className="notice-content">
                <h4>Practice Workspace Initializer</h4>
                <p>
                  You are ready to begin practicing <strong>{problem.title}</strong>!
                  The interactive Learner Practice Workspace and Submission Engine will be
                  activated in the next milestone (Command 05).
                </p>
                <div className="notice-steps">
                  <span>1. Review Requirements (Completed)</span>
                  <span>2. Initialize Attempt Session (Upcoming)</span>
                  <span>3. Structured Submission & Rubric Eval (Upcoming)</span>
                </div>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPracticeNotice(false)}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
