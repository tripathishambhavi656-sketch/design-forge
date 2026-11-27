import React from 'react';

const difficultyColors = {
  EASY: 'badge-easy',
  MEDIUM: 'badge-medium',
  HARD: 'badge-hard'
};

export default function ProblemCard({ problem, onSelect }) {
  return (
    <article className="problem-card">
      <div className="problem-card-header">
        <span className={`badge ${difficultyColors[problem.difficulty] || 'badge-medium'}`}>
          {problem.difficulty}
        </span>
        <span className="category-pill">{problem.category.replace(/_/g, ' ')}</span>
      </div>

      <h3 className="problem-title">{problem.title}</h3>
      <p className="problem-desc">{problem.description}</p>

      <div className="problem-card-footer">
        <span className="req-count">
          📝 {problem.requirementsCount} Requirements
        </span>
        <button
          className="btn btn-secondary"
          onClick={() => onSelect(problem.slug || problem.id)}
        >
          View Details →
        </button>
      </div>
    </article>
  );
}
