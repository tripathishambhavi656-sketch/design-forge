import React from 'react';

export default function Header({ apiStatus }) {
  return (
    <header className="app-header">
      <div className="brand-group">
        <span className="brand-icon">📐</span>
        <div className="brand-text">
          <h1 className="brand-title">Design Forge</h1>
          <p className="brand-subtitle">Low-Level Design Practice Platform</p>
        </div>
      </div>
      <div className="header-actions">
        <span
          className={`status-pill ${
            apiStatus.loading
              ? 'status-loading'
              : apiStatus.connected
              ? 'status-online'
              : 'status-offline'
          }`}
          title={apiStatus.connected ? 'Connected to Design Forge API' : apiStatus.error || 'Offline'}
        >
          {apiStatus.loading
            ? 'Connecting...'
            : apiStatus.connected
            ? 'API Operational'
            : 'API Offline'}
        </span>
      </div>
    </header>
  );
}
