const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const problemService = require('../src/services/problemService');
const { getPool } = require('../src/database/db');
const app = require('../src/index');

describe('Problem Catalog Service & API', () => {
  after(async () => {
    try {
      const pool = getPool();
      if (pool) await pool.end();
    } catch (e) {}
  });
  it('should return all available problems from problemService', async () => {
    const problems = await problemService.getAllProblems();
    assert.ok(Array.isArray(problems));
    assert.equal(problems.length, 3);

    const slugs = problems.map((p) => p.slug);
    assert.ok(slugs.includes('parking-lot-system'));
    assert.ok(slugs.includes('elevator-control-system'));
    assert.ok(slugs.includes('vending-machine'));

    const parking = problems.find((p) => p.slug === 'parking-lot-system');
    assert.equal(parking.title, 'Design a Multi-Floor Parking Lot System');
    assert.equal(parking.difficulty, 'MEDIUM');
    assert.ok(parking.requirementsCount > 0);
  });

  it('should retrieve a problem by its unique ID', async () => {
    const problem = await problemService.getProblemByIdOrSlug('prob-001');
    assert.ok(problem);
    assert.equal(problem.id, 'prob-001');
    assert.equal(problem.slug, 'parking-lot-system');
    assert.ok(Array.isArray(problem.requirements));
    assert.ok(problem.requirements.length >= 5);
    assert.ok(Array.isArray(problem.constraints));
    assert.ok(Array.isArray(problem.evaluationRubrics));
  });

  it('should retrieve a problem by its slug (case-insensitive)', async () => {
    const problem = await problemService.getProblemByIdOrSlug('ELEVATOR-CONTROL-SYSTEM');
    assert.ok(problem);
    assert.equal(problem.id, 'prob-002');
    assert.equal(problem.slug, 'elevator-control-system');
    assert.equal(problem.difficulty, 'HARD');
  });

  it('should return null for non-existent problem ID or slug', async () => {
    const problem = await problemService.getProblemByIdOrSlug('unknown-id-xyz');
    assert.equal(problem, null);
  });

  it('should respond with 200 and list of problems on GET /api/problems', async () => {
    // Start temporary test server
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems`);
      assert.equal(res.status, 200);

      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.count, 3);
      assert.ok(Array.isArray(json.data));
      assert.equal(json.data[0].slug, 'vending-machine'); // Sorted EASY first
    } finally {
      server.close();
    }
  });

  it('should respond with 200 and full problem details on GET /api/problems/:idOrSlug', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system`);
      assert.equal(res.status, 200);

      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.slug, 'parking-lot-system');
      assert.ok(json.data.requirements.length > 0);
    } finally {
      server.close();
    }
  });

  it('should respond with 404 and structured error on GET /api/problems/invalid-problem', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/invalid-problem`);
      assert.equal(res.status, 404);

      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /was not found/);
    } finally {
      server.close();
    }
  });
});
