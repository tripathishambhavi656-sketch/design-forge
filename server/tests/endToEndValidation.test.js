const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('http');
const app = require('../src/index');

describe('Design Forge End-to-End User Journey & Reliability Validation', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://localhost:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => {
      server.close(resolve);
    });
    try {
      const { getPool } = require('../src/database/db');
      const pool = getPool();
      if (pool) await pool.end();
    } catch (e) {}
  });

  const uniqueLearnerId = `e2e-learner-${Date.now()}`;
  let attemptOneId = null;
  let attemptTwoId = null;

  // --------------------------------------------------------------------------
  // Complete 11-Step Learner Journey
  // --------------------------------------------------------------------------
  test('Step 1: Health check endpoint confirms system is operational', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.status, 'ok');
    assert.strictEqual(json.service, 'Design Forge API');
    assert.ok(json.database);
  });

  test('Step 2: Browse problem catalog retrieves curated LLD problems', async () => {
    const res = await fetch(`${baseUrl}/api/problems`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.ok(Array.isArray(json.data));
    assert.ok(json.data.length >= 3, 'Expected at least 3 curated LLD problems');

    const slugs = json.data.map((p) => p.slug);
    assert.ok(slugs.includes('parking-lot-system'));
    assert.ok(slugs.includes('elevator-control-system'));
    assert.ok(slugs.includes('vending-machine'));
  });

  test('Step 3: Open problem details by slug', async () => {
    const res = await fetch(`${baseUrl}/api/problems/parking-lot-system`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.slug, 'parking-lot-system');
    assert.ok(Array.isArray(json.data.requirements));
    assert.ok(json.data.requirements.length > 0);
  });

  test('Step 4: Start a practice attempt (Attempt #1)', async () => {
    const res = await fetch(`${baseUrl}/api/problems/parking-lot-system/attempts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-learner-id': uniqueLearnerId
      },
      body: JSON.stringify({})
    });

    assert.strictEqual(res.status, 201);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.isNew, true);
    assert.strictEqual(json.data.attemptNumber, 1);
    assert.strictEqual(json.data.status, 'STARTED');
    attemptOneId = json.data.id;
    assert.ok(attemptOneId);
  });

  test('Step 5 & 6: Edit and save solution draft (transitions to IN_PROGRESS)', async () => {
    const draftPayload = {
      requirementsUnderstanding:
        'Supports Car, Van, Truck, and Motorcycle with 500 capacity across 3 floors. Non-goals: external payments.',
      classesAndResponsibilities:
        'ParkingLot manages floors and entry/exit terminals. Floor tracks spot occupancy. Spot encapsulates spot state. Ticket records license plate and entry time.',
      relationshipsAndInterfaces:
        'ParkingLot has-a List<Floor>. Floor has-a List<ParkingSpot>. IParkingStrategy interface with NearestFirstStrategy implementation.',
      designReasoning:
        'Strategy pattern enables dynamic swapping of parking algorithms without modifying Floor or ParkingLot. Concurrency handled via spot-level locking.'
    };

    const res = await fetch(`${baseUrl}/api/attempts/${attemptOneId}/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ draftContent: draftPayload })
    });

    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.status, 'IN_PROGRESS');
    assert.strictEqual(
      json.data.draftContent.requirementsUnderstanding,
      draftPayload.requirementsUnderstanding
    );
  });

  test('Step 7 & 8: Submit solution and receive explainable evaluation feedback', async () => {
    const submissionPayload = {
      content: {
        requirementsUnderstanding:
          'Supports Car, Van, Truck, and Motorcycle with 500 capacity across 3 floors. Non-goals: external payments.',
        classesAndResponsibilities:
          'ParkingLot manages floors and entry/exit terminals. Floor tracks spot occupancy. Spot encapsulates spot state. Ticket records license plate and entry time.',
        relationshipsAndInterfaces:
          'ParkingLot has-a List<Floor>. Floor has-a List<ParkingSpot>. IParkingStrategy interface with NearestFirstStrategy implementation.',
        designReasoning:
          'Strategy pattern enables dynamic swapping of parking algorithms without modifying Floor or ParkingLot. Concurrency handled via spot-level locking.'
      }
    };

    const res = await fetch(`${baseUrl}/api/attempts/${attemptOneId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(submissionPayload)
    });

    assert.strictEqual(res.status, 201);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.isDuplicate, false);
    assert.strictEqual(json.data.attempt.status, 'COMPLETED');

    const evalReport = json.data.evaluation;
    assert.strictEqual(evalReport.status, 'COMPLETED');
    assert.ok(typeof evalReport.overallScore === 'number');
    assert.ok(evalReport.overallScore >= 0 && evalReport.overallScore <= 100);
    assert.ok(evalReport.summary.length > 0);
    assert.ok(Array.isArray(evalReport.feedbacks));
    assert.ok(evalReport.feedbacks.length > 0);

    // Verify grounded evidence quotes
    const firstFeedback = evalReport.feedbacks[0];
    assert.ok(firstFeedback.evidence, 'Feedback must cite grounded evidence quote');
    assert.ok(firstFeedback.suggestion, 'Feedback must provide actionable suggestion');
  });

  test('Step 9: View attempt in history', async () => {
    const res = await fetch(
      `${baseUrl}/api/problems/parking-lot-system/attempts?learnerId=${uniqueLearnerId}`
    );
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.count, 1);
    assert.strictEqual(json.data[0].id, attemptOneId);
    assert.strictEqual(json.data[0].status, 'COMPLETED');
    assert.ok(json.data[0].evaluation);
    assert.ok(typeof json.data[0].evaluation.overallScore === 'number');
  });

  test('Step 10: Open previous completed attempt and verify details are preserved', async () => {
    const res = await fetch(`${baseUrl}/api/attempts/${attemptOneId}`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.data.id, attemptOneId);
    assert.strictEqual(json.data.status, 'COMPLETED');
    assert.ok(json.evaluation, 'Evaluation must be loaded');
    assert.ok(json.submission, 'Submission must be loaded');
    assert.ok(json.problem, 'Problem must be loaded');
  });

  test('Step 11: Start a new attempt (Retry) without overwriting previous work (lineage immutability)', async () => {
    const res = await fetch(`${baseUrl}/api/problems/parking-lot-system/attempts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-learner-id': uniqueLearnerId
      },
      body: JSON.stringify({ forceNew: true })
    });

    assert.strictEqual(res.status, 201);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.isNew, true);
    assert.strictEqual(json.data.attemptNumber, 2);
    assert.strictEqual(json.data.status, 'STARTED');
    attemptTwoId = json.data.id;
    assert.notStrictEqual(attemptTwoId, attemptOneId);

    // Verify Attempt #1 remains unchanged in status and history
    const historyRes = await fetch(
      `${baseUrl}/api/problems/parking-lot-system/attempts?learnerId=${uniqueLearnerId}`
    );
    const historyJson = await historyRes.json();
    assert.strictEqual(historyJson.count, 2);

    const att1 = historyJson.data.find((a) => a.id === attemptOneId);
    const att2 = historyJson.data.find((a) => a.id === attemptTwoId);
    assert.ok(att1);
    assert.ok(att2);
    assert.strictEqual(att1.status, 'COMPLETED');
    assert.strictEqual(att1.attemptNumber, 1);
    assert.strictEqual(att2.status, 'STARTED');
    assert.strictEqual(att2.attemptNumber, 2);
  });

  // --------------------------------------------------------------------------
  // Reliability, Edge Cases & Error Handling
  // --------------------------------------------------------------------------
  test('Edge Case: Non-existent problem ID returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/problems/non-existent-problem-id`);
    assert.strictEqual(res.status, 404);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('was not found'));
  });

  test('Edge Case: Non-existent problem history returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/problems/unknown-problem-xyz/attempts`);
    assert.strictEqual(res.status, 404);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('was not found'));
  });

  test('Edge Case: Non-existent attempt ID returns 404', async () => {
    const res = await fetch(`${baseUrl}/api/attempts/phantom-attempt-9999`);
    assert.strictEqual(res.status, 404);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('was not found'));
  });

  test('Edge Case: Incomplete or empty submission is rejected with 400', async () => {
    const res = await fetch(`${baseUrl}/api/attempts/${attemptTwoId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: {
          requirementsUnderstanding: 'Too short',
          classesAndResponsibilities: '',
          relationshipsAndInterfaces: '',
          designReasoning: ''
        }
      })
    });

    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error);
  });

  test('Edge Case: Cannot save draft on completed attempt (returns 400)', async () => {
    const res = await fetch(`${baseUrl}/api/attempts/${attemptOneId}/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        draftContent: {
          requirementsUnderstanding: 'Modified content after completion'
        }
      })
    });

    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('Cannot save draft for attempt in status'));
  });

  test('Edge Case: Duplicate submission returns idempotent HTTP 200', async () => {
    const res = await fetch(`${baseUrl}/api/attempts/${attemptOneId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: {
          requirementsUnderstanding: 'Test duplicate submission idempotency',
          classesAndResponsibilities: 'ClassA, ClassB with single responsibility',
          relationshipsAndInterfaces: 'InterfaceA and InterfaceB',
          designReasoning: 'Reasoning and architectural trade-offs explained'
        }
      })
    });

    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.success, true);
    assert.strictEqual(json.isDuplicate, true);
    assert.strictEqual(json.data.attempt.id, attemptOneId);
  });

  test('Edge Case: Malformed JSON payload returns structured 400 error', async () => {
    const res = await fetch(`${baseUrl}/api/attempts/${attemptTwoId}/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: '{"draftContent": broken-json'
    });

    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('Invalid JSON payload'));
  });

  test('Edge Case: Unrecognized endpoint returns 404 with structured error', async () => {
    const res = await fetch(`${baseUrl}/api/non-existent-route`);
    assert.strictEqual(res.status, 404);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.strictEqual(json.error, 'Endpoint not found');
  });

  test('Security Edge Case: Oversized submission section (> 20,000 chars) is rejected with 400', async () => {
    const hugeText = 'A'.repeat(20005);
    const res = await fetch(`${baseUrl}/api/attempts/${attemptTwoId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-learner-id': uniqueLearnerId
      },
      body: JSON.stringify({
        content: {
          requirementsUnderstanding: hugeText,
          classesAndResponsibilities: 'Valid classes and responsibilities text here',
          relationshipsAndInterfaces: 'Valid relationships and interfaces text here',
          designReasoning: 'Valid design reasoning and architectural trade-offs here'
        }
      })
    });

    assert.strictEqual(res.status, 400);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('exceeds maximum length limit'));
  });

  test('Security Edge Case: Cross-learner access isolation returns 403 Forbidden for another learner ID', async () => {
    // Attempt attemptTwoId was created by uniqueLearnerId
    // Malicious or mismatched learner tries to modify attemptTwoId's draft
    const res = await fetch(`${baseUrl}/api/attempts/${attemptTwoId}/draft`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-learner-id': 'unauthorized-intruder-learner-id'
      },
      body: JSON.stringify({
        draftContent: {
          requirementsUnderstanding: 'Trying to tamper with another learner draft'
        }
      })
    });

    assert.strictEqual(res.status, 403);
    const json = await res.json();
    assert.strictEqual(json.success, false);
    assert.ok(json.error.includes('Access denied'));
  });
});
