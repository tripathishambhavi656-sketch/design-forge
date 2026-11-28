import React from 'react';

export default function Header({
  user,
  currentView,
  onOpenLogin,
  onOpenRegister,
  onOpenDashboard,
  onGoHome,
  onLogout
}) {
  return (
    <header className="app-header">
      <div className="brand-group" onClick={onGoHome} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
        <span className="brand-icon">📐</span>
        <div className="brand-text">
          <h1 className="brand-title">Design Forge</h1>
          <p className="brand-subtitle">Low-Level Design Practice Platform</p>
        </div>
      </div>

      <div className="header-nav-actions">
        {user ? (
          <div className="user-nav-group">
            <button
              className={`nav-btn ${currentView === 'dashboard' ? 'active' : ''}`}
              onClick={onOpenDashboard}
            >
              📊 Dashboard
            </button>
            <button
              className={`nav-btn ${currentView === 'catalog' ? 'active' : ''}`}
              onClick={onGoHome}
            >
              📚 Problems
            </button>
            <div className="user-profile-pill">
              <span className="avatar-dot"></span>
              <span className="user-display-name">{user.name}</span>
            </div>
            <button className="btn-auth-logout" onClick={onLogout} title="Log Out">
              Log Out
            </button>
          </div>
        ) : (
          <div className="guest-nav-group">
            <button
              className={`nav-btn ${currentView === 'catalog' ? 'active' : ''}`}
              onClick={onGoHome}
            >
              📚 Problems
            </button>
            <button className="btn btn-sm btn-secondary" onClick={onOpenLogin}>
              Log In
            </button>
            <button className="btn btn-sm btn-primary" onClick={onOpenRegister}>
              Sign Up
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
