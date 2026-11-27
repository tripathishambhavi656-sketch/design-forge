const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');
const { testDbConnection, getPool } = require('../src/database/db');
const attemptService = require('../src/services/attemptService');
const submissionService = require('../src/services/submissionService');

describe('Targeted Persistence & Restart Survival Verification', () => {
  const uniqueLearnerId = `learner-persist-${Date.now()}`;
  const otherLearnerId = `learner-other-${Date.now()}`;
  let attemptId = null;

  after(async () => {
    try {
      const pool = getPool();
      if (pool) {
        await pool.end();
      }
    } catch (e) {
      // Ignore cleanup error
    }
  });

  it('Step 1: Verifies MySQL connection is active and healthy', async () => {
    const dbStatus = await testDbConnection();
    assert.equal(dbStatus.isConnected, true, `MySQL must be connected: ${dbStatus.message}`);
    assert.match(dbStatus.message, /Successfully connected to MySQL database/);
  });

  it('Step 2: Starts an attempt for a unique learner ID and confirms initialization', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-learner-id': uniqueLearnerId
        },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.isNew, true);
      assert.ok(json.data.id);
      assert.equal(json.data.status, 'STARTED');
      assert.equal(json.data.attemptNumber, 1);
      assert.equal(json.data.learnerId, uniqueLearnerId);

      attemptId = json.data.id;
    } finally {
      server.close();
    }
  });

  it('Step 3: Saves draft content into the attempt and verifies persistence', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    const draftData = {
      requirementsUnderstanding: 'Requirement: Multi-floor parking lot supporting cars, motorcycles, and EV slots.',
      classesAndResponsibilities: 'Class ParkingLot manages floors, Class ParkingSpot manages status and vehicle reference.',
      relationshipsAndInterfaces: 'ParkingLot has-a collection of Floor. Floor has-a list of ParkingSpot.',
      designReasoning: 'Applied Strategy pattern for spot allocation to ensure flexible dynamic algorithms.'
    };

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}/draft`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-learner-id': uniqueLearnerId
        },
        body: JSON.stringify({ draftContent: draftData })
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.status, 'IN_PROGRESS');
      assert.equal(json.data.draftContent.requirementsUnderstanding, draftData.requirementsUnderstanding);
    } finally {
      server.close();
    }
  });

  it('Step 4: Submits the design solution and triggers deterministic evaluation', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    const submissionPayload = {
      content: {
        requirementsUnderstanding: 'Requirement: Multi-floor parking lot supporting cars, motorcycles, and EV slots with gate controllers.',
        classesAndResponsibilities: 'Class ParkingLot manages floors, Class Floor manages spot matrices, Class Ticket tracks parking session.',
        relationshipsAndInterfaces: 'IParkingStrategy defines spot assignment algorithm implemented by NearestFirstStrategy and RandomStrategy.',
        designReasoning: 'Used Strategy Pattern for extensible parking spot allocation and spot-level mutex locks for concurrency safety.'
      }
    };

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-learner-id': uniqueLearnerId
        },
        body: JSON.stringify(submissionPayload)
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.attempt.status, 'COMPLETED');
      assert.ok(json.data.evaluation);
      assert.ok(typeof json.data.evaluation.overallScore === 'number');
      assert.ok(json.data.evaluation.feedbacks.length > 0);
    } finally {
      server.close();
    }
  });

  it('Step 5: Confirms evaluation and attempt are retrieved in attempt history', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts?learnerId=${uniqueLearnerId}`, {
        headers: {
          'x-learner-id': uniqueLearnerId
        }
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.length, 1);
      assert.equal(json.data[0].id, attemptId);
      assert.equal(json.data[0].status, 'COMPLETED');
      assert.ok(json.data[0].evaluation);
      assert.ok(typeof json.data[0].evaluation.overallScore === 'number');
    } finally {
      server.close();
    }
  });

  it('Step 6 & 7: Wipes in-memory stores (simulating restart) and queries history & attempt', async () => {
    // Simulate process death / restart by flushing all in-memory cache stores
    attemptService.attemptsStore.clear();
    submissionService.submissionsStore.clear();
    submissionService.evaluationsStore.clear();

    assert.equal(attemptService.attemptsStore.size, 0, 'Memory store must be empty before query');
    assert.equal(submissionService.submissionsStore.size, 0, 'Submissions store must be empty before query');
    assert.equal(submissionService.evaluationsStore.size, 0, 'Evaluations store must be empty before query');

    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Step 7a: Query history from MySQL after memory wipe
      const historyRes = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts?learnerId=${uniqueLearnerId}`, {
        headers: {
          'x-learner-id': uniqueLearnerId
        }
      });

      assert.equal(historyRes.status, 200);
      const historyJson = await historyRes.json();
      assert.equal(historyJson.success, true);
      assert.equal(historyJson.data.length, 1);

      const restoredAttempt = historyJson.data[0];
      assert.equal(restoredAttempt.id, attemptId);
      assert.equal(restoredAttempt.status, 'COMPLETED');
      assert.equal(restoredAttempt.attemptNumber, 1);
      assert.ok(restoredAttempt.evaluation);
      assert.ok(typeof restoredAttempt.evaluation.overallScore === 'number');

      // Step 7b: Query specific attempt details from MySQL after memory wipe
      const detailRes = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}`, {
        headers: {
          'x-learner-id': uniqueLearnerId
        }
      });

      assert.equal(detailRes.status, 200);
      const detailJson = await detailRes.json();
      assert.equal(detailJson.success, true);
      assert.equal(detailJson.data.id, attemptId);
      assert.equal(detailJson.data.status, 'COMPLETED');
      assert.ok(detailJson.data.draftContent);
      assert.match(detailJson.data.draftContent.requirementsUnderstanding, /Multi-floor parking lot/);
      assert.ok(detailJson.evaluation);
      assert.ok(detailJson.submission);
    } finally {
      server.close();
    }
  });

  it('Step 8 & 9: Starts a retry attempt after restart, ensuring monotonic attempt_number 2 without overwriting attempt 1', async () => {
    // Wipe memory again to test fresh attempt count resolution against MySQL
    attemptService.attemptsStore.clear();

    const server = app.listen(0);
    const port = server.address().port;

    try {
      const retryRes = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-learner-id': uniqueLearnerId
        },
        body: JSON.stringify({ forceNew: true })
      });

      assert.equal(retryRes.status, 201);
      const retryJson = await retryRes.json();
      assert.equal(retryJson.success, true);
      assert.equal(retryJson.isNew, true);
      assert.notEqual(retryJson.data.id, attemptId, 'Retry must generate a brand new attempt ID');
      assert.equal(retryJson.data.attemptNumber, 2, 'Retry attempt number must increment to 2');
      assert.equal(retryJson.data.status, 'STARTED');

      // Check history now contains BOTH attempts ordered chronologically DESC
      const historyRes = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts?learnerId=${uniqueLearnerId}`, {
        headers: {
          'x-learner-id': uniqueLearnerId
        }
      });

      assert.equal(historyRes.status, 200);
      const historyJson = await historyRes.json();
      assert.equal(historyJson.data.length, 2, 'History must contain 2 persistent attempts');
      assert.equal(historyJson.data[0].attemptNumber, 2);
      assert.equal(historyJson.data[1].attemptNumber, 1);
      assert.equal(historyJson.data[1].id, attemptId, 'Attempt 1 was preserved without overwrite');
    } finally {
      server.close();
    }
  });

  it('Step 10: Verifies cross-learner isolation and access boundaries', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Other learner attempting to fetch attemptId should receive 403 Forbidden
      const resForbidden = await fetch(`http://127.0.0.1:${port}/api/attempts/${attemptId}`, {
        headers: {
          'x-learner-id': otherLearnerId
        }
      });

      assert.equal(resForbidden.status, 403);
      const forbiddenJson = await resForbidden.json();
      assert.equal(forbiddenJson.success, false);
      assert.match(forbiddenJson.error, /different learner/i);

      // Other learner should see 0 attempts in their own history for this problem
      const resEmptyHistory = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts?learnerId=${otherLearnerId}`, {
        headers: {
          'x-learner-id': otherLearnerId
        }
      });

      assert.equal(resEmptyHistory.status, 200);
      const emptyHistoryJson = await resEmptyHistory.json();
      assert.equal(emptyHistoryJson.success, true);
      assert.equal(emptyHistoryJson.data.length, 0);
    } finally {
      server.close();
    }
  });
});
