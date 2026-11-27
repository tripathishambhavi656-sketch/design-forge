const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const attemptService = require('../src/services/attemptService');
const { getPool } = require('../src/database/db');
const app = require('../src/index');

describe('Practice Session & Attempt API', () => {
  const testLearnerId = `test-learner-${Date.now()}`;
  let createdAttemptId = null;

  after(async () => {
    try {
      const pool = getPool();
      if (pool) await pool.end();
    } catch (e) {}
  });

  it('should start a new practice attempt for a valid problem via POST /api/problems/:problemId/attempts', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-learner-id': testLearnerId },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.isNew, true);
      assert.ok(json.data.id);
      assert.equal(json.data.status, 'STARTED');
      assert.equal(json.data.problemId, 'prob-001');
      assert.equal(json.data.learnerId, testLearnerId);
      assert.equal(json.problem.slug, 'parking-lot-system');

      createdAttemptId = json.data.id;
    } finally {
      server.close();
    }
  });

  it('should return the existing active attempt when learner clicks Start Practice again (idempotency)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-learner-id': testLearnerId },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.isNew, false);
      assert.equal(json.data.id, createdAttemptId);
    } finally {
      server.close();
    }
  });

  it('should return 404 when starting an attempt for a non-existent problem', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/phantom-problem/attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 404);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /does not exist/);
    } finally {
      server.close();
    }
  });

  it('should retrieve attempt and problem details via GET /api/attempts/:attemptId', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${createdAttemptId}`);
      assert.equal(res.status, 200);

      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.id, createdAttemptId);
      assert.ok(json.problem);
      assert.equal(json.problem.id, 'prob-001');
    } finally {
      server.close();
    }
  });

  it('should return 404 for an unknown attempt ID via GET /api/attempts/:attemptId', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/unknown-attempt-999`);
      assert.equal(res.status, 404);

      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /was not found/);
    } finally {
      server.close();
    }
  });

  it('should save a valid solution draft via PUT /api/attempts/:attemptId/draft', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    const draftPayload = {
      requirementsUnderstanding: 'Multilevel lot supporting compact, large, and EV spots.',
      classesAndResponsibilities: 'ParkingLot, Floor, Spot, Vehicle, Ticket, PaymentService.',
      relationshipsAndInterfaces: 'Floor has a list of Spots. Strategy interface for allocation.',
      designReasoning: 'Strategy pattern ensures OCP compliance when pricing algorithms change.'
    };

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${createdAttemptId}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftContent: draftPayload })
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.status, 'IN_PROGRESS'); // Transitioned to IN_PROGRESS
      assert.equal(json.data.draftContent.classesAndResponsibilities, draftPayload.classesAndResponsibilities);
    } finally {
      server.close();
    }
  });

  it('should reject draft update with 400 when draftContent is missing or invalid', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${createdAttemptId}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}) // Missing draftContent
      });

      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /must contain a draftContent object/);
    } finally {
      server.close();
    }
  });

  it('should reject draft update if attempt is not in active submittable status', async () => {
    let attempt = attemptService.attemptsStore.get(createdAttemptId);
    if (!attempt) {
      await attemptService.getAttemptById(createdAttemptId);
      attempt = attemptService.attemptsStore.get(createdAttemptId);
    }
    attempt.markSubmitted(); // Manually transition to SUBMITTED

    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${createdAttemptId}/draft`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftContent: { text: 'Some text' } })
      });

      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /Cannot save draft for attempt in status "SUBMITTED"/);
    } finally {
      server.close();
    }
  });
});
