import React, { useState, useEffect } from 'react';
import { apiUrl, getApiHeaders } from '../services/api';

const difficultyColors = {
  EASY: 'badge-easy',
  MEDIUM: 'badge-medium',
  HARD: 'badge-hard'
};

const statusColors = {
  STARTED: 'status-started',
  IN_PROGRESS: 'status-in-progress',
  SUBMITTED: 'status-evaluating',
  EVALUATING: 'status-evaluating',
  COMPLETED: 'status-completed',
  ABANDONED: 'status-abandoned'
};

export default function Dashboard({ user, onSelectProblem, onOpenAttempt, onBackToCatalog }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);

  const fetchDashboard = () => {
    setLoading(true);
    setError(null);

    fetch(apiUrl('/api/auth/dashboard'), {
      headers: getApiHeaders()
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Failed to load dashboard (HTTP ${res.status})`);
        }
        return res.json();
      })
      .then((json) => {
        if (json.success && json.data) {
          setDashboardData(json.data);
        } else {
          throw new Error('Could not parse dashboard data.');
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDashboard();
  }, [user]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading your personal practice dashboard...</p>
      </div>
    );
  }

  if (error || !dashboardData) {
    return (
      <div className="error-card dashboard-error-card">
        <h3>Unable to Load Dashboard</h3>
        <p>{error || 'An unexpected error occurred while loading your profile data.'}</p>
        <div className="card-actions">
          <button className="btn btn-secondary" onClick={onBackToCatalog}>
            ← Problem Catalog
          </button>
          <button className="btn btn-primary" onClick={fetchDashboard}>
            ↻ Retry
          </button>
        </div>
      </div>
    );
  }

  const { profile, stats, recentAttempts } = dashboardData;

  return (
    <div className="dashboard-container">
      {/* Top Banner */}
      <div className="dashboard-hero">
        <div className="dashboard-user-info">
          <div className="user-avatar-badge">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2>{profile.name}</h2>
            <p className="user-meta-sub">
              {profile.email} · Member since {new Date(profile.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={onBackToCatalog}>
          ← Browse Problem Catalog
        </button>
      </div>

      {/* Metrics Row */}
      <div className="dashboard-metrics-grid">
        <div className="metric-card">
          <span className="metric-icon">📝</span>
          <div className="metric-content">
            <span className="metric-value">{stats.totalAttempts}</span>
            <span className="metric-label">Total Attempts</span>
          </div>
        </div>

        <div className="metric-card">
          <span className="metric-icon">🎯</span>
          <div className="metric-content">
            <span className="metric-value">{stats.problemsPracticed}</span>
            <span className="metric-label">Problems Explored</span>
          </div>
        </div>

        <div className="metric-card">
          <span className="metric-icon">✅</span>
          <div className="metric-content">
            <span className="metric-value">{stats.completedAttempts}</span>
            <span className="metric-label">Completed Evaluations</span>
          </div>
        </div>

        <div className="metric-card">
          <span className="metric-icon">📊</span>
          <div className="metric-content">
            <span className="metric-value">
              {stats.averageScore !== null ? `${stats.averageScore}%` : 'N/A'}
            </span>
            <span className="metric-label">Average Score</span>
          </div>
        </div>
      </div>

      {/* Recent Practice History */}
      <div className="dashboard-section">
        <div className="section-header-row">
          <h3>Your Practice History</h3>
          <span className="history-count-badge">
            {recentAttempts.length} {recentAttempts.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {recentAttempts.length === 0 ? (
          <div className="empty-state dashboard-empty">
            <p className="empty-icon">📐</p>
            <h4>No Practice Attempts Yet</h4>
            <p>
              You haven't started any system design challenges under this account.
              Explore our curated problem catalog to begin your first practice session!
            </p>
            <button className="btn btn-primary" onClick={onBackToCatalog}>
              Browse Problem Catalog
            </button>
          </div>
        ) : (
          <div className="dashboard-attempts-table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Problem</th>
                  <th>Iteration</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Started</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentAttempts.map((att) => (
                  <tr key={att.id} className="dashboard-table-row">
                    <td>
                      <div className="problem-cell">
                        <span
                          className="problem-link"
                          onClick={() => onSelectProblem(att.problemSlug || att.problemId)}
                        >
                          {att.problemTitle}
                        </span>
                        <span className={`badge ${difficultyColors[att.problemDifficulty] || 'badge-medium'}`}>
                          {att.problemDifficulty}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="attempt-badge">Attempt #{att.attemptNumber}</span>
                    </td>
                    <td>
                      <span className={`status-pill ${statusColors[att.status] || 'status-started'}`}>
                        {att.status}
                      </span>
                    </td>
                    <td>
                      {att.overallScore !== null ? (
                        <span className="score-pill">{att.overallScore}%</span>
                      ) : (
                        <span className="score-pending">—</span>
                      )}
                    </td>
                    <td className="date-cell">
                      {new Date(att.startedAt).toLocaleDateString()} {new Date(att.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-outline"
                        onClick={() => onOpenAttempt(att.id)}
                      >
                        {att.status === 'COMPLETED' ? 'Review Solution' : 'Continue Attempt'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
