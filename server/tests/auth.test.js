const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/index');
const { getPool, closePool } = require('../src/database/db');
const authService = require('../src/services/authService');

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

  it('should verify Milestone 5: complete persistent user flow (register -> practice -> dashboard -> restart/relogin -> history preserved)', async () => {
    const server = app.listen(0);
    const port = server.address().port;
    const persistUserEmail = `persist_${Date.now()}@example.com`;
    const persistUserPassword = 'PersistPassword123!';

    try {
      // 1. User registers
      const regRes = await fetch(`http://127.0.0.1:${port}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Persistence Learner',
          email: persistUserEmail,
          password: persistUserPassword
        })
      });
      assert.equal(regRes.status, 201);
      const regJson = await regRes.json();
      const userToken = regJson.data.token;
      const registeredUserId = regJson.data.user.id;

      // 2. User starts a practice attempt
      const attemptRes = await fetch(`http://127.0.0.1:${port}/api/problems/parking-lot-system/attempts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`
        },
        body: JSON.stringify({})
      });
      assert.equal(attemptRes.status, 201);
      const attemptJson = await attemptRes.json();
      const userAttemptId = attemptJson.data.id;
      assert.equal(attemptJson.data.learnerId, registeredUserId);

      // 3. User saves a draft
      const draftRes = await fetch(`http://127.0.0.1:${port}/api/attempts/${userAttemptId}/draft`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`
        },
        body: JSON.stringify({
          draftContent: {
            requirementsUnderstanding: 'Multi-floor parking lot with persistent learner history validation.',
            classesAndResponsibilities: 'ParkingLot, Floor, Spot, Ticket.',
            relationshipsAndInterfaces: 'IParkingStrategy defines allocation.',
            designReasoning: 'Strategy pattern ensures flexible algorithm swapping.'
          }
        })
      });
      assert.equal(draftRes.status, 200);

      // 4. User opens Dashboard and sees the active attempt
      const dashRes1 = await fetch(`http://127.0.0.1:${port}/api/auth/dashboard`, {
        headers: { Authorization: `Bearer ${userToken}` }
      });
      assert.equal(dashRes1.status, 200);
      const dashJson1 = await dashRes1.json();
      assert.equal(dashJson1.data.stats.totalAttempts, 1);
      assert.equal(dashJson1.data.recentAttempts[0].id, userAttemptId);

      // 5. User logs out
      const logoutRes = await fetch(`http://127.0.0.1:${port}/api/auth/logout`, { method: 'POST' });
      assert.equal(logoutRes.status, 200);

      // 6. User logs back in
      const loginRes = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: persistUserEmail,
          password: persistUserPassword
        })
      });
      assert.equal(loginRes.status, 200);
      const loginJson = await loginRes.json();
      const newSessionToken = loginJson.data.token;

      // 7. Verify the same practice history and attempt are still visible in the dashboard
      const dashRes2 = await fetch(`http://127.0.0.1:${port}/api/auth/dashboard`, {
        headers: { Authorization: `Bearer ${newSessionToken}` }
      });
      assert.equal(dashRes2.status, 200);
      const dashJson2 = await dashRes2.json();
      assert.equal(dashJson2.data.stats.totalAttempts, 1);
      assert.equal(dashJson2.data.recentAttempts[0].id, userAttemptId);
      assert.equal(dashJson2.data.recentAttempts[0].problemTitle, 'Design a Multi-Floor Parking Lot System');
    } finally {
      server.close();
    }
  });

  it('should enforce production security by failing safely if JWT_SECRET is missing or default in production', () => {
    const originalEnv = { ...process.env };
    try {
      process.env.NODE_ENV = 'production';

      // 1. Missing secret
      delete process.env.JWT_SECRET;
      assert.throws(
        () => authService.getJwtSecret(),
        /FATAL: JWT_SECRET environment variable is missing/,
        'Must fail with fatal configuration error when JWT_SECRET is unset in production'
      );

      // 2. Default/insecure placeholder secret
      process.env.JWT_SECRET = 'design_forge_jwt_dev_secret_change_in_prod';
      assert.throws(
        () => authService.getJwtSecret(),
        /FATAL: JWT_SECRET environment variable is missing, empty, or using an insecure default/,
        'Must reject predictable fallback secret in production'
      );

      // 3. Valid production secret provided
      process.env.JWT_SECRET = 'test_custom_secure_secret_for_production_verification_only';
      const prodSecret = authService.getJwtSecret();
      assert.equal(prodSecret, 'test_custom_secure_secret_for_production_verification_only');
    } finally {
      process.env = originalEnv;
    }
  });

  it('should verify database migration idempotency on repeated startups without schema or data errors', async () => {
    const { ensureDatabaseInitialized } = require('../src/database/db');
    // Run migration multiple times to simulate multiple server restarts
    await assert.doesNotReject(
      async () => {
        await ensureDatabaseInitialized(true);
        await ensureDatabaseInitialized(true);
      },
      'Repeated database initialization must be completely idempotent and never fail'
    );
  });
});
