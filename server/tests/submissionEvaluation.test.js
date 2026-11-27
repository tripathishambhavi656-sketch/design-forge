const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');
const { getPool } = require('../src/database/db');

describe('Submission & Explainable Evaluation Pipeline', () => {
  const evalLearnerId = `eval-test-user-${Date.now()}`;
  let attemptId = null;

  after(async () => {
    try {
      const pool = getPool();
      if (pool) await pool.end();
    } catch (e) {}
  });

  const validDesign = {
    requirementsUnderstanding: 'The system must support automated spot allocation, dynamic pricing based on spot type, and multiple vehicle categories (cars, vans, electric cars). Scope covers a single multi-floor facility.',
    classesAndResponsibilities: 'ParkingLot (facade managing floors), Level (tracks floor-level spot matrices), ParkingSpot (encapsulates spot number, SpotType, and occupancy state), Ticket (stores entry time, vehicle plate, spot ID), PaymentService (calculates duration and processes billing).',
    relationshipsAndInterfaces: 'Interfaces: IParkingStrategy implemented by NearestFirstStrategy. Relationships: ParkingLot has-a List<Level>, Level has-a List<ParkingSpot>, Ticket references Vehicle and ParkingSpot.',
    designReasoning: 'Applied Strategy pattern for spot allocation to adhere to Open-Closed Principle. Trade-off: Used in-memory concurrency locks at the spot level rather than locking entire floor to optimize gate throughput.'
  };

  it('should create a fresh attempt for testing submission', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-learner-id': evalLearnerId },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      attemptId = json.data.id;
      assert.ok(attemptId);
    } finally {
      server.close();
    }
  });

  it('should reject submission with 400 when sections are incomplete or missing', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: {
            requirementsUnderstanding: 'Too short',
            classesAndResponsibilities: 'Only one class.'
            // Missing relationships and reasoning!
          }
        })
      });

      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /is required|is too brief/);
    } finally {
      server.close();
    }
  });

  it('should submit a valid design and return structured explainable evaluation (HTTP 201)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: validDesign })
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.isDuplicate, false);

      // Verify Attempt
      assert.equal(json.data.attempt.status, 'COMPLETED');
      assert.ok(json.data.attempt.completedAt);

      // Verify Submission
      assert.ok(json.data.submission.id);
      assert.equal(json.data.submission.formatType, 'TEXT_DESIGN');

      // Verify Evaluation
      const evaluation = json.data.evaluation;
      assert.ok(evaluation.id);
      assert.equal(evaluation.status, 'COMPLETED');
      assert.ok(evaluation.overallScore >= 70);
      assert.ok(evaluation.summary.length > 20);

      // Verify Grounded Rubric Feedbacks
      assert.ok(Array.isArray(evaluation.feedbacks));
      assert.equal(evaluation.feedbacks.length, 4);

      for (const fb of evaluation.feedbacks) {
        assert.ok(fb.criterion);
        assert.ok(fb.score >= 0 && fb.score <= 100);
        assert.ok(fb.evidence.length > 10, 'Must cite concrete evidence from submission');
        assert.ok(fb.suggestion.length > 10, 'Must provide actionable improvement suggestion');
        assert.ok(fb.confidence > 0.8);
      }
    } finally {
      server.close();
    }
  });

  it('should handle duplicate submission safely without re-evaluating (HTTP 200, idempotent)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: validDesign })
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.isDuplicate, true);
      assert.equal(json.data.attempt.status, 'COMPLETED');
    } finally {
      server.close();
    }
  });

  it('should retrieve evaluation via GET /api/attempts/:attemptId/evaluation', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}/evaluation`);
      assert.equal(res.status, 200);

      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.attemptId, attemptId);
      assert.equal(json.data.status, 'COMPLETED');
      assert.equal(json.data.feedbacks.length, 4);
    } finally {
      server.close();
    }
  });

  it('should return 404 for unknown attempt evaluation', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/unknown-att-xyz/evaluation`);
      assert.equal(res.status, 404);

      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /was not found/);
    } finally {
      server.close();
    }
  });
});
