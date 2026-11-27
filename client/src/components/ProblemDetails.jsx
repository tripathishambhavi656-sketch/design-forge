import React, { useState, useEffect } from 'react';

const difficultyColors = {
  EASY: 'badge-easy',
  MEDIUM: 'badge-medium',
  HARD: 'badge-hard'
};

export default function ProblemDetails({ problemIdOrSlug, onBack, onStartPractice }) {
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [startingAttempt, setStartingAttempt] = useState(false);
  const [attemptError, setAttemptError] = useState(null);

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

  const handleStartPractice = async () => {
    if (!problem) return;
    setStartingAttempt(true);
    setAttemptError(null);

    try {
      const res = await fetch(`/api/problems/${problem.id}/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to start practice session.');
      }

      const attemptId = json.data.id;
      if (onStartPractice) {
        onStartPractice(attemptId);
      }
    } catch (err) {
      console.error('Error starting practice session:', err);
      setAttemptError(err.message);
      setStartingAttempt(false);
    }
  };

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
              onClick={handleStartPractice}
              disabled={startingAttempt}
            >
              {startingAttempt ? 'Initializing Workspace...' : 'Start Practice Session →'}
            </button>
            <span className="cta-hint">
              Interactive low-level design workspace with persistent draft saving
            </span>
          </div>

          {attemptError && (
            <div className="error-card" style={{ margin: '1rem 0 0 0', padding: '1rem' }}>
              <p>Failed to initialize practice session: {attemptError}</p>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
