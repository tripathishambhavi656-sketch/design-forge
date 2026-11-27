const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');
const { getPool } = require('../src/database/db');

describe('Attempt History, Review & Retry API', () => {
  const learnerId = `history-test-user-${Date.now()}`;
  let firstAttemptId = null;
  let secondAttemptId = null;

  after(async () => {
    try {
      const pool = getPool();
      if (pool) await pool.end();
    } catch (e) {}
  });

  const validDesign = {
    requirementsUnderstanding: 'Multilevel parking lot with car, van, and motorcycle spots.',
    classesAndResponsibilities: 'ParkingLot, Floor, Spot, Vehicle, Ticket, PaymentService.',
    relationshipsAndInterfaces: 'IParkingStrategy interface, ParkingLot has-a Floor list.',
    designReasoning: 'Strategy pattern ensures pluggability of nearest spot allocation.'
  };

  it('should start first attempt for parking-lot-system', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-learner-id': learnerId },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.isNew, true);
      assert.equal(json.data.attemptNumber, 1);
      firstAttemptId = json.data.id;
    } finally {
      server.close();
    }
  });

  it('should submit and complete the first attempt', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${firstAttemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: validDesign })
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.data.attempt.status, 'COMPLETED');
      assert.ok(json.data.evaluation.overallScore >= 70);
    } finally {
      server.close();
    }
  });

  it('should start a fresh retry attempt (forceNew=true) with incremented attemptNumber', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-learner-id': learnerId },
        body: JSON.stringify({ forceNew: true })
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.isNew, true);
      assert.notEqual(json.data.id, firstAttemptId, 'Retry must generate a new attempt record');
      assert.equal(json.data.attemptNumber, 2, 'Attempt number must be incremented');
      assert.equal(json.data.status, 'STARTED');
      secondAttemptId = json.data.id;
    } finally {
      server.close();
    }
  });

  it('should retrieve attempt history via GET /api/problems/:problemId/attempts', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(
        `http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts?learnerId=${learnerId}`
      );
      assert.equal(res.status, 200);

      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.count >= 2);

      // Verify ordering: newest attempt first
      assert.equal(json.data[0].id, secondAttemptId);
      assert.equal(json.data[0].attemptNumber, 2);
      assert.equal(json.data[0].status, 'STARTED');

      // Verify previous attempt is preserved with its completed evaluation
      const prevAttempt = json.data.find((a) => a.id === firstAttemptId);
      assert.ok(prevAttempt);
      assert.equal(prevAttempt.status, 'COMPLETED');
      assert.ok(prevAttempt.evaluation);
      assert.ok(prevAttempt.evaluation.overallScore >= 70);
      assert.equal(prevAttempt.evaluation.status, 'COMPLETED');
    } finally {
      server.close();
    }
  });

  it('should review previous completed attempt via GET /api/attempts/:attemptId with full evaluation and submission', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${firstAttemptId}`);
      assert.equal(res.status, 200);

      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.id, firstAttemptId);
      assert.equal(json.data.status, 'COMPLETED');
      assert.ok(json.evaluation);
      assert.equal(json.evaluation.feedbacks.length, 4);
      assert.ok(json.submission);
      assert.equal(json.submission.content.requirementsUnderstanding, validDesign.requirementsUnderstanding);
    } finally {
      server.close();
    }
  });
});
