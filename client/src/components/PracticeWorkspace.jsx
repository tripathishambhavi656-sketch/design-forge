import React, { useState, useEffect } from 'react';
import EvaluationReport from './EvaluationReport';
import { apiUrl } from '../services/api';

const difficultyColors = {
  EASY: 'badge-easy',
  MEDIUM: 'badge-medium',
  HARD: 'badge-hard'
};

const SECTIONS = [
  {
    id: 'requirementsUnderstanding',
    title: '1. Requirements & Assumptions',
    subtitle: 'Clarify domain scope, user journey assumptions, and explicit non-goals.',
    placeholder: 'Example:\n- Assumptions: 100 spots per floor across 5 levels.\n- Supported vehicle types: Car, Van, Truck, Motorcycle, EV.\n- Non-goals: Multi-city synchronization or payment gateway integration.'
  },
  {
    id: 'classesAndResponsibilities',
    title: '2. Classes & Responsibilities',
    subtitle: 'List primary domain entities, data fields, and single-responsibility duties.',
    placeholder: 'Example:\n- ParkingLot: Aggregates Floors, manages entry/exit gates.\n- Floor: Tracks available spots, spot matrices by type.\n- ParkingSpot: Encapsulates spot number, SpotType, and occupancy state.\n- Ticket: Issues ticketId, entryTimestamp, vehiclePlate, assignedSpotId.'
  },
  {
    id: 'relationshipsAndInterfaces',
    title: '3. Relationships & Interfaces',
    subtitle: 'Describe class relationships (inheritance, composition) and extensible interfaces.',
    placeholder: 'Example:\n- Interfaces: IParkingStrategy (NearestFirstStrategy, RandomStrategy).\n- Relationships:\n  - ParkingLot has-a List<Floor>\n  - Floor has-a List<ParkingSpot>\n  - Ticket references Vehicle and ParkingSpot'
  },
  {
    id: 'designReasoning',
    title: '4. Design Reasoning & Trade-offs',
    subtitle: 'Explain pattern choices (e.g. Strategy, Factory, State) and architectural trade-offs.',
    placeholder: 'Example:\n- Strategy Pattern used for spot allocation to adhere to Open-Closed Principle.\n- Concurrency Trade-off: Used spot-level locking rather than locking the entire floor for high throughput.\n- Extensibility: Adding EV charging spots requires no change to allocation algorithm.'
  }
];

export default function PracticeWorkspace({ attemptId: initialAttemptId, onBack }) {
  const [currentAttemptId, setCurrentAttemptId] = useState(initialAttemptId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [problem, setProblem] = useState(null);

  const [activeSection, setActiveSection] = useState('requirementsUnderstanding');
  const [draftContent, setDraftContent] = useState({
    requirementsUnderstanding: '',
    classesAndResponsibilities: '',
    relationshipsAndInterfaces: '',
    designReasoning: ''
  });

  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'unsaved' | 'error'
  const [lastSavedAt, setLastSavedAt] = useState(null);

  // Submission & Evaluation State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);
  const [evaluationResult, setEvaluationResult] = useState(null);

  // Fetch attempt and problem data
  useEffect(() => {
    setLoading(true);
    setEvaluationResult(null);
    setSubmissionError(null);

    fetch(apiUrl(`/api/attempts/${currentAttemptId}`))
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load attempt (${res.status})`);
        return res.json();
      })
      .then((json) => {
        if (json.success && json.data) {
          setAttempt(json.data);
          setProblem(json.problem);

          if (json.data.draftContent) {
            setDraftContent({
              requirementsUnderstanding: json.data.draftContent.requirementsUnderstanding || '',
              classesAndResponsibilities: json.data.draftContent.classesAndResponsibilities || '',
              relationshipsAndInterfaces: json.data.draftContent.relationshipsAndInterfaces || '',
              designReasoning: json.data.draftContent.designReasoning || ''
            });
          }

          setLastSavedAt(new Date(json.data.updatedAt || json.data.startedAt));
          setSaveStatus('saved');

          // If attempt was already completed, load its evaluation
          if (json.data.status === 'COMPLETED') {
            if (json.evaluation) {
              setEvaluationResult({
                evaluation: json.evaluation,
                submission: json.submission || { content: json.data.draftContent || {} }
              });
            } else {
              fetch(apiUrl(`/api/attempts/${currentAttemptId}/evaluation`))
                .then((evalRes) => evalRes.json())
                .then((evalJson) => {
                  if (evalJson.success && evalJson.data) {
                    setEvaluationResult({
                      evaluation: evalJson.data,
                      submission: json.submission || { content: json.data.draftContent || {} }
                    });
                  }
                })
                .catch((e) => console.warn('Could not load completed evaluation:', e));
            }
          }
        } else {
          throw new Error(json.error || 'Attempt could not be retrieved.');
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [currentAttemptId]);

  // Handle draft field changes
  const handleFieldChange = (field, value) => {
    setDraftContent((prev) => ({
      ...prev,
      [field]: value
    }));
    setSaveStatus('unsaved');
    setSubmissionError(null);
  };

  // Save draft
  const handleSaveDraft = async () => {
    setSaveStatus('saving');
    try {
      const res = await fetch(apiUrl(`/api/attempts/${currentAttemptId}/draft`), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftContent })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to save draft.');
      }

      setAttempt(json.data);
      setSaveStatus('saved');
      setLastSavedAt(new Date());
    } catch (err) {
      console.error('Save draft error:', err);
      setSaveStatus('error');
    }
  };

  // Submit solution & trigger evaluation pipeline
  const handleSubmitSolution = async () => {
    setSubmissionError(null);

    // 1. Client-side section completeness pre-check
    for (const sec of SECTIONS) {
      const val = (draftContent[sec.id] || '').trim();
      if (val.length < 20) {
        setActiveSection(sec.id);
        setSubmissionError(
          `Section "${sec.title}" requires more detail (minimum 20 characters) before submitting for evaluation.`
        );
        return;
      }
    }

    setIsSubmitting(true);

    try {
      // Auto-save draft before submitting
      await handleSaveDraft();

      const res = await fetch(apiUrl(`/api/attempts/${currentAttemptId}/submit`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draftContent })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Submission evaluation failed.');
      }

      setAttempt(json.data.attempt);
      setEvaluationResult({
        evaluation: json.data.evaluation,
        submission: json.data.submission
      });
      setIsSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error('Submission error:', err);
      setSubmissionError(err.message);
      setIsSubmitting(false);
    }
  };

  // Start next retry attempt for the same problem
  const handleRetryNextAttempt = async () => {
    setLoading(true);
    try {
      const res = await fetch(apiUrl(`/api/problems/${problem.id}/attempts`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-learner-id': attempt?.learnerId || 'guest_learner'
        },
        body: JSON.stringify({ forceNew: true })
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to start next attempt.');
      }

      setCurrentAttemptId(json.data.id);
      setEvaluationResult(null);
      setDraftContent({
        requirementsUnderstanding: '',
        classesAndResponsibilities: '',
        relationshipsAndInterfaces: '',
        designReasoning: ''
      });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="workspace-loading">
        <div className="spinner"></div>
        <p>Loading your Design Forge practice workspace...</p>
      </div>
    );
  }

  if (error || !attempt || !problem) {
    return (
      <div className="workspace-error-card">
        <h3>Unable to Load Practice Workspace</h3>
        <p>{error || 'Practice attempt could not be found.'}</p>
        <button className="btn btn-primary" onClick={onBack}>
          ← Return to Problem Catalog
        </button>
      </div>
    );
  }

  // If evaluated, show the explainable Evaluation Report view!
  if (evaluationResult) {
    return (
      <EvaluationReport
        problem={problem}
        attempt={attempt}
        submission={evaluationResult.submission}
        evaluation={evaluationResult.evaluation}
        onRetry={handleRetryNextAttempt}
        onBackToCatalog={onBack}
      />
    );
  }

  const currentSectionMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  return (
    <div className="practice-workspace">
      {/* Top Workspace Header Bar */}
      <div className="workspace-top-bar">
        <div className="workspace-nav-left">
          <button className="btn-back" onClick={onBack}>
            ← Problem Catalog
          </button>
          <div className="workspace-problem-meta">
            <span className={`badge ${difficultyColors[problem.difficulty] || 'badge-medium'}`}>
              {problem.difficulty}
            </span>
            <h2 className="workspace-problem-title">{problem.title}</h2>
          </div>
        </div>

        <div className="workspace-nav-right">
          <div className="save-indicator">
            {saveStatus === 'saved' && (
              <span className="save-status-text saved">
                ✓ Saved {lastSavedAt ? `at ${lastSavedAt.toLocaleTimeString()}` : ''}
              </span>
            )}
            {saveStatus === 'saving' && (
              <span className="save-status-text saving">
                <span className="mini-spinner"></span> Saving draft...
              </span>
            )}
            {saveStatus === 'unsaved' && (
              <span className="save-status-text unsaved">
                ● Unsaved changes
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="save-status-text error">
                ⚠ Save failed (Retry)
              </span>
            )}
          </div>

          <button
            className="btn btn-secondary btn-sm"
            onClick={handleSaveDraft}
            disabled={saveStatus === 'saving' || isSubmitting}
          >
            💾 Save Draft
          </button>

          <button
            className="btn btn-primary btn-sm"
            onClick={handleSubmitSolution}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Evaluating...' : 'Submit Solution →'}
          </button>
        </div>
      </div>

      {/* Validation / Error Banner */}
      {submissionError && (
        <div className="submission-error-banner">
          <span className="error-icon">⚠️</span>
          <div className="error-message">
            <strong>Validation Required:</strong> {submissionError}
          </div>
          <button className="btn-close-sm" onClick={() => setSubmissionError(null)}>
            ×
          </button>
        </div>
      )}

      {/* Main Split Layout: Reference Panel + Design Editor */}
      <div className="workspace-layout">
        {/* Left Column: Problem Specification Reference */}
        <aside className="workspace-reference-panel">
          <div className="panel-header">
            <h3>Problem Specification</h3>
            <span className="attempt-badge">Attempt #{attempt.attemptNumber}</span>
          </div>

          <div className="reference-scroll-area">
            <section className="reference-block">
              <h4>Description</h4>
              <p>{problem.description}</p>
            </section>

            <section className="reference-block">
              <h4>Functional Requirements</h4>
              <ul className="spec-list">
                {problem.requirements?.map((req, i) => (
                  <li key={i}>
                    <span className="spec-check">✓</span>
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </section>

            {problem.constraints && problem.constraints.length > 0 && (
              <section className="reference-block">
                <h4>Technical Constraints</h4>
                <ul className="spec-list">
                  {problem.constraints.map((c, i) => (
                    <li key={i}>
                      <span className="spec-bullet">▸</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {problem.evaluationRubrics && problem.evaluationRubrics.length > 0 && (
              <section className="reference-block">
                <h4>Evaluation Rubrics Preview</h4>
                <div className="rubrics-list">
                  {problem.evaluationRubrics.map((r, i) => (
                    <div key={i} className="rubric-mini-tag">
                      <strong>{typeof r === 'string' ? r : r.criterion}</strong>
                      {r.description && <small>{r.description}</small>}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </aside>

        {/* Right Column: Structured LLD Solution Editor */}
        <section className="workspace-editor-panel">
          {/* Section Navigation Tabs */}
          <div className="editor-tabs">
            {SECTIONS.map((sec) => {
              const charCount = (draftContent[sec.id] || '').trim().length;
              return (
                <button
                  key={sec.id}
                  className={`editor-tab-btn ${activeSection === sec.id ? 'active' : ''}`}
                  onClick={() => setActiveSection(sec.id)}
                >
                  <span className="tab-title">{sec.title.split('.')[1] || sec.title}</span>
                  <span className={`tab-count ${charCount >= 20 ? 'count-ok' : ''}`}>
                    {charCount} chars
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Section Header */}
          <div className="active-section-header">
            <h3>{currentSectionMeta.title}</h3>
            <p>{currentSectionMeta.subtitle}</p>
          </div>

          {/* Active Section Textarea */}
          <div className="editor-textarea-wrapper">
            <textarea
              className="solution-textarea"
              value={draftContent[activeSection] || ''}
              onChange={(e) => handleFieldChange(activeSection, e.target.value)}
              placeholder={currentSectionMeta.placeholder}
              rows={16}
            />
          </div>

          {/* Editor Footer Status Bar */}
          <div className="editor-footer-bar">
            <div className="section-stats">
              <span>Section Characters: {(draftContent[activeSection] || '').length}</span>
              <span className="stats-divider">·</span>
              <span>
                Total Design Words:{' '}
                {Object.values(draftContent)
                  .join(' ')
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean).length}
              </span>
            </div>
            <div className="editor-actions">
              <button
                className="btn btn-secondary btn-sm"
                onClick={handleSaveDraft}
                disabled={saveStatus === 'saving' || isSubmitting}
              >
                💾 Save Changes
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleSubmitSolution}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Evaluating...' : 'Submit for Evaluation →'}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Evaluating Overlay */}
      {isSubmitting && (
        <div className="modal-backdrop">
          <div className="modal-card evaluation-progress-modal">
            <div className="spinner large-spinner"></div>
            <h3>Evaluating Your Low-Level Design</h3>
            <p>
              Analyzing class responsibilities, checking interface contracts, and generating
              grounded rubric feedback...
            </p>
            <div className="eval-steps-ticker">
              <span>1. Deterministic Structural Verification</span>
              <span>2. SOLID Principles & Coupling Analysis</span>
              <span>3. Grounding Feedback on Solution Evidence</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
