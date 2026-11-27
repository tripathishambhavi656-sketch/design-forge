import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ProblemList from './components/ProblemList';
import ProblemDetails from './components/ProblemDetails';
import PracticeWorkspace from './components/PracticeWorkspace';
import { apiUrl } from './services/api';
import './App.css';

function App() {
  const [view, setView] = useState('catalog'); // 'catalog' | 'details' | 'workspace'
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  const [currentAttemptId, setCurrentAttemptId] = useState(null);

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [apiStatus, setApiStatus] = useState({
    loading: true,
    connected: false,
    error: null
  });

  const fetchProblems = () => {
    setLoading(true);
    setError(null);
    fetch(apiUrl('/api/problems'))
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load problem catalog (HTTP ${res.status})`);
        }
        return res.json();
      })
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setProblems(json.data);
        } else {
          throw new Error('Invalid problem catalog data received.');
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  const checkHealth = () => {
    fetch(apiUrl('/api/health'))
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(() => {
        setApiStatus({ loading: false, connected: true, error: null });
      })
      .catch((err) => {
        setApiStatus({ loading: false, connected: false, error: err.message });
      });
  };

  useEffect(() => {
    checkHealth();
    fetchProblems();
  }, []);

  const handleSelectProblem = (idOrSlug) => {
    setSelectedProblemId(idOrSlug);
    setView('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPractice = (attemptId) => {
    setCurrentAttemptId(attemptId);
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToCatalog = () => {
    setView('catalog');
    setSelectedProblemId(null);
    setCurrentAttemptId(null);
  };

  return (
    <div className="app-container">
      <Header apiStatus={apiStatus} />

      <main className="main-content">
        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading Design Forge problem catalog...</p>
          </div>
        )}

        {error && !loading && (
          <div className="error-card">
            <h3>Unable to Load Problem Catalog</h3>
            <p>{error}</p>
            <p className="error-hint">
              Ensure the backend Express server is running on port 5000.
            </p>
            <button className="btn btn-primary" onClick={fetchProblems}>
              ↻ Retry Connection
            </button>
          </div>
        )}

        {!loading && !error && view === 'catalog' && (
          <ProblemList
            problems={problems}
            onSelectProblem={handleSelectProblem}
          />
        )}

        {!loading && !error && view === 'details' && selectedProblemId && (
          <ProblemDetails
            problemIdOrSlug={selectedProblemId}
            onBack={handleBackToCatalog}
            onStartPractice={handleStartPractice}
          />
        )}

        {!loading && !error && view === 'workspace' && currentAttemptId && (
          <PracticeWorkspace
            attemptId={currentAttemptId}
            onBack={handleBackToCatalog}
          />
        )}
      </main>

      <footer className="app-footer">
        <div className="footer-content">
          <p><strong>Design Forge</strong> · Low-Level Design Practice & Evaluation Platform</p>
          <p className="footer-sub">
            Built for engineering candidates to analyze problem requirements,
            model abstractions, and build explainable design trade-offs.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;
