const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../domain/User');
const { getPool, testDbConnection } = require('../database/db');

class AuthService {
  constructor() {
    /** @type {Map<string, User>} in-memory users cache keyed by ID */
    this.usersStore = new Map();
    /** @type {Map<string, string>} index from normalized email to user ID */
    this.emailIndex = new Map();
  }

  getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (process.env.NODE_ENV === 'production') {
      if (!secret || secret.trim() === '' || secret === 'design_forge_jwt_dev_secret_change_in_prod') {
        throw new Error(
          'FATAL: JWT_SECRET environment variable is missing, empty, or using an insecure default in production. ' +
          'Configure a secure, random JWT_SECRET in your production environment settings before starting the server.'
        );
      }
      return secret;
    }
    return secret || (process.env.NODE_ENV === 'test' ? 'design_forge_test_jwt_secret_key' : 'design_forge_jwt_dev_secret_change_in_prod');
  }

  generateToken(user) {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name
      },
      this.getJwtSecret(),
      { expiresIn: '7d' }
    );
  }

  verifyToken(token) {
    try {
      return jwt.verify(token, this.getJwtSecret());
    } catch (err) {
      return null;
    }
  }

  /**
   * Registers a new user account.
   * @param {Object} params
   * @param {string} params.name
   * @param {string} params.email
   * @param {string} params.password
   * @returns {Promise<{ user: Object, token: string }>}
   */
  async register({ name, email, password }) {
    User.validateName(name);
    User.validateEmail(email);
    User.validatePassword(password);

    const normalizedEmail = email.trim().toLowerCase();

    // 1. Check duplicate email in memory
    if (this.emailIndex.has(normalizedEmail)) {
      throw new Error('An account with this email address already exists.');
    }

    // 2. Check duplicate email in MySQL if connected
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [existing] = await pool.query(
          'SELECT id FROM users WHERE email = ? LIMIT 1',
          [normalizedEmail]
        );
        if (existing && existing.length > 0) {
          throw new Error('An account with this email address already exists.');
        }
      }
    } catch (err) {
      if (err.message.includes('already exists')) {
        throw err;
      }
      console.warn('MySQL email check failed, falling back to memory:', err.message);
    }

    // 3. Hash password securely
    const passwordHash = await bcrypt.hash(password, 10);
    const userId = `usr-${crypto.randomUUID()}`;

    const user = new User({
      id: userId,
      name,
      email: normalizedEmail,
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    // 4. Save in memory
    this.usersStore.set(user.id, user);
    this.emailIndex.set(normalizedEmail, user.id);

    // 5. Persist to MySQL if connected
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        await pool.execute(
          `INSERT INTO users (id, name, email, password_hash, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            user.id,
            user.name,
            user.email,
            user.passwordHash,
            user.createdAt,
            user.updatedAt
          ]
        );
      }
    } catch (err) {
      console.warn('MySQL user insert failed, operating in-memory:', err.message);
    }

    const token = this.generateToken(user);
    return {
      user: user.toJSON(),
      token
    };
  }

  /**
   * Authenticates user with email and password.
   * @param {Object} params
   * @param {string} params.email
   * @param {string} params.password
   * @returns {Promise<{ user: Object, token: string }>}
   */
  async login({ email, password }) {
    if (!email || !password) {
      throw new Error('Email and password are required.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    let user = null;

    // Check memory first
    const memoryId = this.emailIndex.get(normalizedEmail);
    if (memoryId && this.usersStore.has(memoryId)) {
      user = this.usersStore.get(memoryId);
    }

    // Fall back to MySQL if not in memory
    if (!user) {
      try {
        const dbHealth = await testDbConnection();
        if (dbHealth.isConnected) {
          const pool = getPool();
          const [rows] = await pool.query(
            'SELECT * FROM users WHERE email = ? LIMIT 1',
            [normalizedEmail]
          );
          if (rows && rows.length > 0) {
            const row = rows[0];
            user = new User({
              id: row.id,
              name: row.name,
              email: row.email,
              passwordHash: row.password_hash,
              createdAt: row.created_at,
              updatedAt: row.updated_at
            });
            this.usersStore.set(user.id, user);
            this.emailIndex.set(normalizedEmail, user.id);
          }
        }
      } catch (err) {
        console.warn('MySQL lookup failed in login:', err.message);
      }
    }

    if (!user) {
      throw new Error('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid email or password.');
    }

    const token = this.generateToken(user);
    return {
      user: user.toJSON(),
      token
    };
  }

  /**
   * Retrieves a user by their unique ID.
   * @param {string} id
   * @returns {Promise<User|null>}
   */
  async getUserById(id) {
    if (!id || typeof id !== 'string') return null;
    const trimmedId = id.trim();

    if (this.usersStore.has(trimmedId)) {
      return this.usersStore.get(trimmedId);
    }

    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(
          'SELECT * FROM users WHERE id = ? LIMIT 1',
          [trimmedId]
        );
        if (rows && rows.length > 0) {
          const row = rows[0];
          const user = new User({
            id: row.id,
            name: row.name,
            email: row.email,
            passwordHash: row.password_hash,
            createdAt: row.created_at,
            updatedAt: row.updated_at
          });
          this.usersStore.set(user.id, user);
          this.emailIndex.set(user.email, user.id);
          return user;
        }
      }
    } catch (err) {
      console.warn('MySQL lookup failed in getUserById:', err.message);
    }

    return null;
  }

  /**
   * Retrieves aggregated dashboard data for an authenticated user.
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  async getUserDashboard(userId) {
    const user = await this.getUserById(userId);
    if (!user) {
      throw new Error('User account not found.');
    }

    let userAttempts = [];

    // Query MySQL for attempts belonging to this user
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(
          `SELECT a.id, a.problem_id, a.learner_id, a.user_id, a.attempt_number, a.status,
                  a.started_at, a.completed_at, a.created_at, a.updated_at,
                  p.title AS problem_title, p.slug AS problem_slug, p.difficulty AS problem_difficulty,
                  e.overall_score, e.summary AS evaluation_summary
           FROM attempts a
           LEFT JOIN problems p ON a.problem_id = p.id
           LEFT JOIN evaluations e ON e.attempt_id = a.id
           WHERE a.learner_id = ? OR a.user_id = ?
           ORDER BY a.started_at DESC`,
          [userId, userId]
        );
        if (rows && rows.length > 0) {
          userAttempts = rows.map((r) => ({
            id: r.id,
            problemId: r.problem_id,
            problemTitle: r.problem_title || 'Unknown Problem',
            problemSlug: r.problem_slug || '',
            problemDifficulty: r.problem_difficulty || 'MEDIUM',
            attemptNumber: r.attempt_number,
            status: r.status,
            overallScore: r.overall_score !== null ? Number(r.overall_score) : null,
            evaluationSummary: r.evaluation_summary || null,
            startedAt: r.started_at,
            completedAt: r.completed_at
          }));
        }
      }
    } catch (err) {
      console.warn('MySQL query failed in getUserDashboard, using memory fallback:', err.message);
    }

    // Merge in-memory attempts if not captured or in fallback
    const attemptService = require('./attemptService');
    const problemService = require('./problemService');
    const subService = require('./submissionService');

    for (const att of attemptService.attemptsStore.values()) {
      if ((att.learnerId === userId || att.userId === userId) && !userAttempts.some((a) => a.id === att.id)) {
        const prob = await problemService.getProblemByIdOrSlug(att.problemId);
        const evalJson = await subService.getEvaluationByAttemptId(att.id);
        userAttempts.push({
          id: att.id,
          problemId: att.problemId,
          problemTitle: prob?.title || 'Unknown Problem',
          problemSlug: prob?.slug || '',
          problemDifficulty: prob?.difficulty || 'MEDIUM',
          attemptNumber: att.attemptNumber,
          status: att.status,
          overallScore: evalJson?.overallScore !== undefined ? evalJson.overallScore : null,
          evaluationSummary: evalJson?.summary || null,
          startedAt: att.startedAt,
          completedAt: att.completedAt
        });
      }
    }

    // Sort latest first
    userAttempts.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));

    // Calculate aggregated stats
    const totalAttempts = userAttempts.length;
    const distinctProblems = new Set(userAttempts.map((a) => a.problemId));
    const problemsPracticed = distinctProblems.size;
    const completedAttempts = userAttempts.filter((a) => a.status === 'COMPLETED').length;

    const evaluatedScores = userAttempts
      .map((a) => a.overallScore)
      .filter((s) => typeof s === 'number' && !isNaN(s));

    const averageScore = evaluatedScores.length > 0
      ? Number((evaluatedScores.reduce((sum, s) => sum + s, 0) / evaluatedScores.length).toFixed(1))
      : null;

    return {
      profile: user.toJSON(),
      stats: {
        totalAttempts,
        problemsPracticed,
        completedAttempts,
        averageScore
      },
      recentAttempts: userAttempts.slice(0, 15)
    };
  }
}

module.exports = new AuthService();
