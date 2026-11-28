import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ProblemList from './components/ProblemList';
import ProblemDetails from './components/ProblemDetails';
import PracticeWorkspace from './components/PracticeWorkspace';
import Dashboard from './components/Dashboard';
import AuthModal from './components/AuthModal';
import { apiUrl, getApiHeaders, getStoredUser, setStoredUser, clearAuth, getAuthToken } from './services/api';
import './App.css';

function App() {
  const [view, setView] = useState('catalog'); // 'catalog' | 'details' | 'workspace' | 'dashboard'
  const [selectedProblemId, setSelectedProblemId] = useState(null);
  const [currentAttemptId, setCurrentAttemptId] = useState(null);

  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Authentication State
  const [user, setUser] = useState(getStoredUser());
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login'); // 'login' | 'register'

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

  // Verify and refresh current authenticated session
  const verifySession = () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      return;
    }

    fetch(apiUrl('/api/auth/me'), {
      headers: getApiHeaders()
    })
      .then((res) => {
        if (!res.ok) {
          clearAuth();
          setUser(null);
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (json && json.success && json.data?.user) {
          setUser(json.data.user);
          setStoredUser(json.data.user);
        }
      })
      .catch(() => {
        // Network fallback: keep stored user if offline
      });
  };

  useEffect(() => {
    verifySession();
    fetchProblems();
  }, []);

  const handleOpenLogin = () => {
    setAuthModalMode('login');
    setAuthModalOpen(true);
  };

  const handleOpenRegister = () => {
    setAuthModalMode('register');
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (authenticatedUser) => {
    setUser(authenticatedUser);
    setAuthModalOpen(false);
  };

  const handleLogout = () => {
    fetch(apiUrl('/api/auth/logout'), { method: 'POST' }).catch(() => {});
    clearAuth();
    setUser(null);
    if (view === 'dashboard') {
      setView('catalog');
    }
  };

  const handleOpenDashboard = () => {
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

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

  const handleOpenAttempt = (attemptId) => {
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
      <Header
        user={user}
        currentView={view}
        onOpenLogin={handleOpenLogin}
        onOpenRegister={handleOpenRegister}
        onOpenDashboard={handleOpenDashboard}
        onGoHome={handleBackToCatalog}
        onLogout={handleLogout}
      />

      <main className="main-content">
        {loading && view === 'catalog' && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading Design Forge problem catalog...</p>
          </div>
        )}

        {error && !loading && view === 'catalog' && (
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

        {view === 'details' && selectedProblemId && (
          <ProblemDetails
            problemIdOrSlug={selectedProblemId}
            onBack={handleBackToCatalog}
            onStartPractice={handleStartPractice}
          />
        )}

        {view === 'workspace' && currentAttemptId && (
          <PracticeWorkspace
            attemptId={currentAttemptId}
            onBack={handleBackToCatalog}
          />
        )}

        {view === 'dashboard' && user && (
          <Dashboard
            user={user}
            onSelectProblem={handleSelectProblem}
            onOpenAttempt={handleOpenAttempt}
            onBackToCatalog={handleBackToCatalog}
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

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}

export default App;
