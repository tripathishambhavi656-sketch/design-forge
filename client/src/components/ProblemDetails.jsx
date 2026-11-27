import React, { useState, useEffect } from 'react';
import { apiUrl, getApiHeaders } from '../services/api';

const difficultyColors = {
  EASY: 'badge-easy',
  MEDIUM: 'badge-medium',
  HARD: 'badge-hard'
};

const statusColors = {
  COMPLETED: 'status-completed',
  IN_PROGRESS: 'status-in-progress',
  STARTED: 'status-started',
  ABANDONED: 'status-abandoned'
};

export default function ProblemDetails({ problemIdOrSlug, onBack, onStartPractice }) {
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [startingAttempt, setStartingAttempt] = useState(false);
  const [attemptError, setAttemptError] = useState(null);

  // Attempt History state
  const [attempts, setAttempts] = useState([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  // Fetch problem specification
  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(apiUrl(`/api/problems/${problemIdOrSlug}`))
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load problem (${res.status})`);
        }
        return res.json();
      })
      .then((json) => {
        if (json.success && json.data) {
          setProblem(json.data);
          loadAttemptHistory(json.data.id);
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

  const loadAttemptHistory = (problemId) => {
    setLoadingAttempts(true);
    fetch(apiUrl(`/api/problems/${problemId}/attempts`), {
      headers: getApiHeaders()
    })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setAttempts(json.data);
        }
        setLoadingAttempts(false);
      })
      .catch((err) => {
        console.warn('Failed to fetch attempt history:', err);
        setLoadingAttempts(false);
      });
  };

  const handleStartPractice = async (forceNew = false) => {
    if (!problem) return;
    setStartingAttempt(true);
    setAttemptError(null);

    try {
      const res = await fetch(apiUrl(`/api/problems/${problem.id}/attempts`), {
        method: 'POST',
        headers: getApiHeaders(),
        body: JSON.stringify({ forceNew })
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

  const activeAttempt = attempts.find(
    (a) => a.status === 'STARTED' || a.status === 'IN_PROGRESS'
  );
  const completedAttempts = attempts.filter((a) => a.status === 'COMPLETED');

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

        {/* Functional Requirements */}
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

        {/* Technical Constraints */}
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

        {/* Evaluation Rubrics Preview */}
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

        {/* Attempt History Section */}
        <section className="details-section history-section">
          <div className="history-section-header">
            <h3 className="section-title">
              <span className="icon">📜</span> Attempt History & Iterations ({attempts.length})
            </h3>
            {attempts.length > 0 && (
              <span className="history-subtitle">
                Track how your design decisions evolve across practice attempts
              </span>
            )}
          </div>

          {loadingAttempts && (
            <div className="history-loading">
              <span className="mini-spinner"></span> Loading previous attempt records...
            </div>
          )}

          {!loadingAttempts && attempts.length === 0 && (
            <div className="history-empty-box">
              <p>You haven't attempted this problem yet.</p>
              <small>Click "Start Practice Session" below to initialize Attempt #1.</small>
            </div>
          )}

          {!loadingAttempts && attempts.length > 0 && (
            <div className="attempts-history-list">
              {attempts.map((att) => {
                const isCompleted = att.status === 'COMPLETED';
                const hasScore = att.evaluation && att.evaluation.overallScore !== null;
                const score = hasScore ? Math.round(att.evaluation.overallScore) : null;

                return (
                  <div key={att.id} className="history-attempt-card">
                    <div className="attempt-card-main">
                      <div className="attempt-header-row">
                        <span className="attempt-num-badge">Attempt #{att.attemptNumber}</span>
                        <span className={`status-pill ${statusColors[att.status] || 'status-started'}`}>
                          {att.status.replace(/_/g, ' ')}
                        </span>
                        {hasScore && (
                          <span
                            className={`score-pill ${
                              score >= 80 ? 'score-high' : score >= 60 ? 'score-mid' : 'score-low'
                            }`}
                          >
                            Score: {score}/100
                          </span>
                        )}
                      </div>

                      <div className="attempt-details-row">
                        <span className="timestamp">
                          Started: {new Date(att.startedAt).toLocaleDateString()} at{' '}
                          {new Date(att.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {att.completedAt && (
                          <span className="timestamp">
                            · Completed: {new Date(att.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>

                      {att.evaluation?.summary && (
                        <p className="attempt-summary-snippet">
                          "{att.evaluation.summary}"
                        </p>
                      )}
                    </div>

                    <div className="attempt-card-action">
                      {isCompleted ? (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onStartPractice(att.id)}
                        >
                          Review Evaluation →
                        </button>
                      ) : (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => onStartPractice(att.id)}
                        >
                          Continue Draft →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CTA Container with Retry Flow */}
        <div className="cta-container">
          <div className="cta-action-row">
            {activeAttempt ? (
              <>
                <button
                  className="btn btn-primary btn-large"
                  onClick={() => onStartPractice(activeAttempt.id)}
                  disabled={startingAttempt}
                >
                  Continue Attempt #{activeAttempt.attemptNumber} →
                </button>
                <button
                  className="btn btn-secondary btn-large"
                  onClick={() => handleStartPractice(true)}
                  disabled={startingAttempt}
                >
                  + Start Fresh Attempt (Retry)
                </button>
              </>
            ) : (
              <button
                className="btn btn-primary btn-large"
                onClick={() => handleStartPractice(false)}
                disabled={startingAttempt}
              >
                {startingAttempt
                  ? 'Initializing Workspace...'
                  : attempts.length > 0
                  ? `Start New Attempt #${attempts.length + 1} (Retry) →`
                  : 'Start Practice Session →'}
              </button>
            )}
            <span className="cta-hint">
              Iterative LLD practice: review rubric weaknesses and refine design abstractions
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
