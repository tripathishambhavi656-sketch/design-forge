const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { Attempt, AttemptStatus } = require('../src/domain/Attempt');

describe('Attempt Domain Entity & State Machine', () => {
  it('should initialize a new attempt in STARTED status', () => {
    const attempt = new Attempt({
      id: 'att-001',
      problemId: 'prob-001',
      learnerId: 'user-42'
    });

    assert.equal(attempt.status, AttemptStatus.STARTED);
    assert.equal(attempt.attemptNumber, 1);
    assert.equal(attempt.canSubmit(), true);
    assert.equal(attempt.completedAt, null);
  });

  it('should permit valid forward lifecycle transitions', () => {
    const attempt = new Attempt({
      id: 'att-002',
      problemId: 'prob-001',
      learnerId: 'user-42'
    });

    // STARTED -> IN_PROGRESS
    attempt.markInProgress();
    assert.equal(attempt.status, AttemptStatus.IN_PROGRESS);
    assert.equal(attempt.canSubmit(), true);

    // IN_PROGRESS -> SUBMITTED
    attempt.markSubmitted();
    assert.equal(attempt.status, AttemptStatus.SUBMITTED);
    assert.equal(attempt.canSubmit(), false);

    // SUBMITTED -> EVALUATING
    attempt.markEvaluating();
    assert.equal(attempt.status, AttemptStatus.EVALUATING);

    // EVALUATING -> COMPLETED
    attempt.markCompleted();
    assert.equal(attempt.status, AttemptStatus.COMPLETED);
    assert.ok(attempt.completedAt instanceof Date);
  });

  it('should reject illegal state transitions', () => {
    const attempt = new Attempt({
      id: 'att-003',
      problemId: 'prob-001',
      learnerId: 'user-42',
      status: AttemptStatus.COMPLETED
    });

    // Terminal state cannot transition anywhere
    assert.throws(
      () => attempt.transitionTo(AttemptStatus.STARTED),
      { message: /Illegal state transition from COMPLETED to STARTED/ }
    );

    assert.throws(
      () => attempt.transitionTo(AttemptStatus.SUBMITTED),
      { message: /Illegal state transition from COMPLETED to SUBMITTED/ }
    );
  });

  it('should allow marking an attempt as ABANDONED from STARTED or IN_PROGRESS', () => {
    const attempt = new Attempt({
      id: 'att-004',
      problemId: 'prob-001',
      learnerId: 'user-42'
    });

    attempt.markAbandoned();
    assert.equal(attempt.status, AttemptStatus.ABANDONED);
    assert.equal(attempt.canSubmit(), false);
  });
});
