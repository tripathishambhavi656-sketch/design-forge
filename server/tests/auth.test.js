const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');
const { getPool, closePool } = require('../src/database/db');

describe('Backend Authentication & User-Specific Ownership', () => {
  const timestamp = Date.now();
  const testEmail = `alice_${timestamp}@example.com`;
  const otherEmail = `bob_${timestamp}@example.com`;
  const testPassword = 'StrongPassword123!';

  let authToken = null;
  let testUserId = null;
  let otherAuthToken = null;
  let otherUserId = null;
  let createdAttemptId = null;

  after(async () => {
    await closePool();
  });

  it('should register a new user successfully (HTTP 201)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice Developer',
          email: testEmail,
          password: testPassword
        })
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.data.user);
      assert.ok(json.data.token);
      assert.equal(json.data.user.email, testEmail);
      assert.equal(json.data.user.name, 'Alice Developer');
      assert.equal(json.data.user.passwordHash, undefined, 'Password hash must never be returned');

      authToken = json.data.token;
      testUserId = json.data.user.id;
    } finally {
      server.close();
    }
  });

  it('should reject duplicate email registration with 400', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Alice Duplicate',
          email: testEmail,
          password: 'AnotherPassword123!'
        })
      });

      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /already exists/i);
    } finally {
      server.close();
    }
  });

  it('should reject registration with invalid email or weak password', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Invalid User',
          email: 'not-an-email',
          password: '123'
        })
      });

      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.success, false);
    } finally {
      server.close();
    }
  });

  it('should login with valid credentials (HTTP 200)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: testPassword
        })
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.data.token);
      assert.equal(json.data.user.id, testUserId);
    } finally {
      server.close();
    }
  });

  it('should reject login with wrong password (HTTP 401)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: testEmail,
          password: 'WrongPassword999!'
        })
      });

      assert.equal(res.status, 401);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /Invalid email or password/i);
    } finally {
      server.close();
    }
  });

  it('should return current authenticated profile via GET /api/auth/me', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.user.id, testUserId);
      assert.equal(json.data.user.email, testEmail);
    } finally {
      server.close();
    }
  });

  it('should reject GET /api/auth/me without token (HTTP 401)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/me`);
      assert.equal(res.status, 401);
      const json = await res.json();
      assert.equal(json.success, false);
    } finally {
      server.close();
    }
  });

  it('should register a second user for boundary and ownership isolation tests', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Bob Peer',
          email: otherEmail,
          password: testPassword
        })
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      otherAuthToken = json.data.token;
      otherUserId = json.data.user.id;
    } finally {
      server.close();
    }
  });

  it('should start an attempt associated with the authenticated user ID on the server', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      // Even if client sends a spoofed x-learner-id header, authenticated user ID must take precedence!
      const res = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          'x-learner-id': 'spoofed_guest_id'
        },
        body: JSON.stringify({})
      });

      assert.equal(res.status, 201);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.equal(json.data.learnerId, testUserId, 'Server must enforce authenticated user ID as attempt owner');
      createdAttemptId = json.data.id;
    } finally {
      server.close();
    }
  });

  it('should prevent another user from accessing the private attempt (HTTP 403 Forbidden)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${createdAttemptId}`, {
        headers: {
          Authorization: `Bearer ${otherAuthToken}`
        }
      });

      assert.equal(res.status, 403);
      const json = await res.json();
      assert.equal(json.success, false);
      assert.match(json.error, /different learner/i);
    } finally {
      server.close();
    }
  });

  it('should prevent anonymous guest from accessing authenticated user attempt (HTTP 403 Forbidden)', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/attempts/${createdAttemptId}`, {
        headers: {
          'x-learner-id': 'random_guest_user'
        }
      });

      assert.equal(res.status, 403);
      const json = await res.json();
      assert.equal(json.success, false);
    } finally {
      server.close();
    }
  });

  it('should return aggregated practice progress in GET /api/auth/dashboard', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/dashboard`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      });

      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
      assert.ok(json.data.profile);
      assert.equal(json.data.profile.email, testEmail);
      assert.ok(json.data.stats);
      assert.equal(json.data.stats.totalAttempts >= 1, true);
      assert.equal(json.data.stats.problemsPracticed >= 1, true);
      assert.ok(Array.isArray(json.data.recentAttempts));
      assert.equal(json.data.recentAttempts.length >= 1, true);
      assert.equal(json.data.recentAttempts[0].id, createdAttemptId);
    } finally {
      server.close();
    }
  });

  it('should respond with 200 on logout', async () => {
    const server = app.listen(0);
    const port = server.address().port;

    try {
      const res = await fetch(`http://127.0.0.1:${port}/api/auth/logout`, {
        method: 'POST'
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.success, true);
    } finally {
      server.close();
    }
  });
});
