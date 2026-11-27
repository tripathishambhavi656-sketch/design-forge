import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [healthStatus, setHealthStatus] = useState({
    loading: true,
    connected: false,
    data: null,
    error: null
  });

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        setHealthStatus({
          loading: false,
          connected: true,
          data,
          error: null
        });
      })
      .catch((err) => {
        setHealthStatus({
          loading: false,
          connected: false,
          data: null,
          error: err.message
        });
      });
  }, []);

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="brand-group">
          <span className="brand-icon">📐</span>
          <div className="brand-text">
            <h1 className="brand-title">Design Forge</h1>
            <p className="brand-subtitle">Low-Level Design Practice Platform</p>
          </div>
        </div>
        <div className="header-badge">Milestone 02 · Skeleton</div>
      </header>

      <main className="main-content">
        <section className="hero-section">
          <h2>Master Object-Oriented & Low-Level Design</h2>
          <p className="hero-description">
            A focused environment built for engineering candidates to analyze problem requirements,
            model abstractions and class responsibilities, and receive transparent, rubric-based feedback.
          </p>
        </section>

        <section className="status-card">
          <div className="status-header">
            <h3>Backend Health Check</h3>
            <span
              className={`status-pill ${
                healthStatus.loading
                  ? 'status-loading'
                  : healthStatus.connected
                  ? 'status-online'
                  : 'status-offline'
              }`}
            >
              {healthStatus.loading
                ? 'Connecting...'
                : healthStatus.connected
                ? 'Operational'
                : 'Disconnected'}
            </span>
          </div>
          <div className="status-body">
            {healthStatus.loading && <p>Probing backend API at <code>/api/health</code>...</p>}
            {healthStatus.connected && (
              <div className="health-details">
                <p><strong>Service:</strong> {healthStatus.data?.service}</p>
                <p><strong>Status:</strong> {healthStatus.data?.status}</p>
                <p><strong>Version:</strong> {healthStatus.data?.version}</p>
                <p><strong>Server Timestamp:</strong> {healthStatus.data?.timestamp}</p>
              </div>
            )}
            {healthStatus.error && (
              <div className="health-error">
                <p>Failed to connect to backend: <code>{healthStatus.error}</code></p>
                <small>Ensure the Express server is running on port 5000.</small>
              </div>
            )}
          </div>
        </section>

        <section className="pillars-grid">
          <div className="pillar-card">
            <div className="pillar-icon">🎯</div>
            <h4>Targeted LLD Problems</h4>
            <p>Curated design problems (Parking Lot, Elevator System, Vending Machine) with unambiguous requirements.</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">🔄</div>
            <h4>Practice & Submission</h4>
            <p>Structured capture of classes, interfaces, relationships, and design trade-offs.</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">⚖️</div>
            <h4>Explainable Evaluation</h4>
            <p>Deterministic completeness checks coupled with rubric-based AI design reasoning.</p>
          </div>
          <div className="pillar-card">
            <div className="pillar-icon">📈</div>
            <h4>Attempt History</h4>
            <p>Track design revisions over time to observe real learning and architectural evolution.</p>
          </div>
        </section>
      </main>

      <footer className="app-footer">
        <p>Design Forge · Built for practical, iterative software design craftsmanship</p>
      </footer>
    </div>
  );
}

export default App;
