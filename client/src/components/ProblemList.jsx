import React, { useState } from 'react';
import ProblemCard from './ProblemCard';

export default function ProblemList({ problems, onSelectProblem }) {
  const [filterDifficulty, setFilterDifficulty] = useState('ALL');

  const filtered = problems.filter((p) => {
    if (filterDifficulty === 'ALL') return true;
    return p.difficulty === filterDifficulty;
  });

  return (
    <div className="catalog-container">
      <div className="catalog-hero">
        <h2>Practice Low-Level Design</h2>
        <p className="hero-subtext">
          Select a curated problem below. Analyze domain entities, allocate single-responsibility
          duties, abstract clean interfaces, and prepare for structured rubric evaluation.
        </p>

        <div className="filter-bar">
          <span className="filter-label">Filter by difficulty:</span>
          {['ALL', 'EASY', 'MEDIUM', 'HARD'].map((diff) => (
            <button
              key={diff}
              className={`filter-btn ${filterDifficulty === diff ? 'active' : ''}`}
              onClick={() => setFilterDifficulty(diff)}
            >
              {diff}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>No problems found matching filter <strong>{filterDifficulty}</strong>.</p>
        </div>
      ) : (
        <div className="problems-grid">
          {filtered.map((problem) => (
            <ProblemCard
              key={problem.id}
              problem={problem}
              onSelect={onSelectProblem}
            />
          ))}
        </div>
      )}
    </div>
  );
}
