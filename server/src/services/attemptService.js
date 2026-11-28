const crypto = require('crypto');
const { Attempt, AttemptStatus } = require('../domain/Attempt');
const problemService = require('./problemService');
const { getPool, testDbConnection } = require('../database/db');

/**
 * Attempt Service
 * Manages practice session lifecycles, idempotency, draft persistence, and problem association.
 * Gracefully operates in hybrid mode: persists to MySQL when online and caches in-memory for resilience.
 */
class AttemptService {
  constructor() {
    /** @type {Map<string, Attempt>} In-memory store fallback */
    this.attemptsStore = new Map();
  }

  /**
   * Starts a new practice attempt for a learner on a given problem.
   * If forceNew is false and an active attempt (STARTED or IN_PROGRESS) already exists,
   * returns the existing active attempt to prevent duplicate attempts.
   * If forceNew is true, creates a new numbered attempt session.
   * @param {Object} params
   * @param {string} params.problemIdOrSlug
   * @param {string} [params.learnerId='guest_learner']
   * @param {boolean} [params.forceNew=false]
   * @returns {Promise<Object>} The created or active attempt and problem summary
   */
  async createAttempt({ problemIdOrSlug, learnerId = 'guest_learner', userId = null, forceNew = false }) {
    if (!problemIdOrSlug || typeof problemIdOrSlug !== 'string') {
      throw new Error('Problem identifier is required.');
    }

    const problem = await problemService.getProblemByIdOrSlug(problemIdOrSlug);
    if (!problem) {
      throw new Error(`Problem "${problemIdOrSlug}" does not exist.`);
    }

    const canonicalProblemId = problem.id;
    const sanitizedLearnerId = (learnerId || 'guest_learner').trim();
    const canonicalUserId = userId || (sanitizedLearnerId.startsWith('usr-') ? sanitizedLearnerId : null);

    // Check for existing active attempt (idempotency check) unless explicitly forced
    if (!forceNew) {
      const existingActive = await this.findActiveAttempt(canonicalProblemId, sanitizedLearnerId);
      if (existingActive) {
        return {
          isNew: false,
          attempt: existingActive.toJSON(),
          problem
        };
      }
    }

    // Determine attempt number
    const count = await this.countLearnerAttempts(canonicalProblemId, sanitizedLearnerId);
    const attemptNumber = count + 1;

    const newAttempt = new Attempt({
      id: `att-${crypto.randomUUID()}`,
      problemId: canonicalProblemId,
      learnerId: sanitizedLearnerId,
      userId: canonicalUserId,
      attemptNumber,
      status: AttemptStatus.STARTED,
      draftContent: {
        requirementsUnderstanding: '',
        classesAndResponsibilities: '',
        relationshipsAndInterfaces: '',
        designReasoning: ''
      },
      startedAt: new Date()
    });

    // Store in-memory
    this.attemptsStore.set(newAttempt.id, newAttempt);

    // Persist to MySQL if available
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        // Ensure problem exists in MySQL to satisfy foreign key constraint
        const [probRows] = await pool.query('SELECT id FROM problems WHERE id = ? LIMIT 1', [newAttempt.problemId]);
        if (!probRows || probRows.length === 0) {
          await pool.execute(
            `INSERT INTO problems (id, slug, title, description, difficulty, category, requirements, constraints, evaluation_rubrics, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              problem.id,
              problem.slug,
              problem.title,
              problem.description,
              problem.difficulty,
              problem.category,
              JSON.stringify(problem.requirements || []),
              JSON.stringify(problem.constraints || []),
              JSON.stringify(problem.evaluationRubrics || []),
              problem.createdAt || new Date(),
              problem.updatedAt || new Date()
            ]
          );
        }

        try {
          await pool.execute(
            `INSERT INTO attempts (id, problem_id, learner_id, user_id, attempt_number, status, draft_content, started_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              newAttempt.id,
              newAttempt.problemId,
              newAttempt.learnerId,
              newAttempt.userId,
              newAttempt.attemptNumber,
              newAttempt.status,
              JSON.stringify(newAttempt.draftContent),
              newAttempt.startedAt,
              newAttempt.createdAt,
              newAttempt.updatedAt
            ]
          );
        } catch (insertColErr) {
          await pool.execute(
            `INSERT INTO attempts (id, problem_id, learner_id, attempt_number, status, draft_content, started_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              newAttempt.id,
              newAttempt.problemId,
              newAttempt.learnerId,
              newAttempt.attemptNumber,
              newAttempt.status,
              JSON.stringify(newAttempt.draftContent),
              newAttempt.startedAt,
              newAttempt.createdAt,
              newAttempt.updatedAt
            ]
          );
        }
      }
    } catch (err) {
      console.warn('MySQL insert failed in createAttempt, operating in-memory:', err.message);
    }

    return {
      isNew: true,
      attempt: newAttempt.toJSON(),
      problem
    };
  }

  /**
   * Retrieves an attempt by ID, including its associated problem details.
   * @param {string} attemptId
   * @returns {Promise<{ attempt: Object, problem: Object }|null>}
   */
  async getAttemptById(attemptId) {
    if (!attemptId || typeof attemptId !== 'string') {
      return null;
    }

    const trimmedId = attemptId.trim();
    let attempt = this.attemptsStore.get(trimmedId);

    if (!attempt) {
      try {
        const dbHealth = await testDbConnection();
        if (dbHealth.isConnected) {
          const pool = getPool();
          const [rows] = await pool.query(`SELECT * FROM attempts WHERE id = ? LIMIT 1`, [trimmedId]);
          if (rows && rows.length > 0) {
            const row = rows[0];
            attempt = new Attempt({
              id: row.id,
              problemId: row.problem_id,
              learnerId: row.learner_id,
              userId: row.user_id || (row.learner_id && row.learner_id.startsWith('usr-') ? row.learner_id : null),
              attemptNumber: row.attempt_number,
              status: row.status,
              draftContent: typeof row.draft_content === 'string' ? JSON.parse(row.draft_content) : row.draft_content,
              startedAt: row.started_at,
              completedAt: row.completed_at,
              createdAt: row.created_at,
              updatedAt: row.updated_at
            });
            this.attemptsStore.set(attempt.id, attempt);
          }
        }
      } catch (err) {
        console.warn('MySQL lookup failed in getAttemptById:', err.message);
      }
    }

    if (!attempt) {
      return null;
    }

    const problem = await problemService.getProblemByIdOrSlug(attempt.problemId);
    const subService = require('./submissionService');
    const evaluation = await subService.getEvaluationByAttemptId(attempt.id);
    const submission = await subService.getSubmissionByAttemptId(attempt.id);

    return {
      attempt: attempt.toJSON(),
      problem,
      evaluation,
      submission
    };
  }

  /**
   * Retrieves all attempts for a given problem and learner, ordered by attemptNumber descending.
   * Enriches each attempt with an evaluation summary if completed.
   * @param {string} problemIdOrSlug
   * @param {string} [learnerId='guest_learner']
   * @returns {Promise<Object[]>}
   */
  async getAttemptsForProblem(problemIdOrSlug, learnerId = 'guest_learner') {
    if (!problemIdOrSlug || typeof problemIdOrSlug !== 'string') {
      return [];
    }
    const problem = await problemService.getProblemByIdOrSlug(problemIdOrSlug);
    if (!problem) return [];

    const canonicalProblemId = problem.id;
    const sanitizedLearnerId = (learnerId || 'guest_learner').trim();

    const attemptsList = [];
    const seenIds = new Set();

    for (const attempt of this.attemptsStore.values()) {
      if (attempt.problemId === canonicalProblemId && attempt.learnerId === sanitizedLearnerId) {
        attemptsList.push(attempt);
        seenIds.add(attempt.id);
      }
    }

    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(
          `SELECT * FROM attempts WHERE problem_id = ? AND learner_id = ? ORDER BY attempt_number DESC`,
          [canonicalProblemId, sanitizedLearnerId]
        );
        if (rows && rows.length > 0) {
          for (const row of rows) {
            if (!seenIds.has(row.id)) {
              const att = new Attempt({
                id: row.id,
                problemId: row.problem_id,
                learnerId: row.learner_id,
                userId: row.user_id || (row.learner_id && row.learner_id.startsWith('usr-') ? row.learner_id : null),
                attemptNumber: row.attempt_number,
                status: row.status,
                draftContent: typeof row.draft_content === 'string' ? JSON.parse(row.draft_content) : row.draft_content,
                startedAt: row.started_at,
                completedAt: row.completed_at,
                createdAt: row.created_at,
                updatedAt: row.updated_at
              });
              attemptsList.push(att);
              seenIds.add(att.id);
            }
          }
        }
      }
    } catch (err) {
      console.warn('MySQL lookup failed in getAttemptsForProblem:', err.message);
    }

    // Sort by attemptNumber DESC (latest first)
    attemptsList.sort((a, b) => b.attemptNumber - a.attemptNumber);

    // Enrich with evaluation summary
    const subService = require('./submissionService');
    const enriched = await Promise.all(
      attemptsList.map(async (att) => {
        const json = att.toJSON();
        const evaluation = await subService.getEvaluationByAttemptId(att.id);
        return {
          ...json,
          evaluation: evaluation
            ? {
                overallScore: evaluation.overallScore,
                status: evaluation.status,
                summary: evaluation.summary,
                evaluatedAt: evaluation.evaluatedAt
              }
            : null
        };
      })
    );

    return enriched;
  }

  /**
   * Saves or updates the learner's draft content on an active attempt.
   * @param {string} attemptId
   * @param {Object} draftContent
   * @returns {Promise<Object>}
   */
  async saveDraft(attemptId, draftContent) {
    const data = await this.getAttemptById(attemptId);
    if (!data) {
      throw new Error(`Attempt with identifier "${attemptId}" was not found.`);
    }

    const attempt = this.attemptsStore.get(attemptId);
    if (!attempt) {
      throw new Error(`Attempt instance "${attemptId}" not in active store.`);
    }

    // Domain validation & state transition to IN_PROGRESS
    attempt.saveDraft(draftContent);

    // Update in MySQL if connected
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        await pool.execute(
          `UPDATE attempts SET status = ?, draft_content = ?, updated_at = ? WHERE id = ?`,
          [attempt.status, JSON.stringify(attempt.draftContent), attempt.updatedAt, attempt.id]
        );
      }
    } catch (err) {
      console.warn('MySQL update failed in saveDraft:', err.message);
    }

    return {
      success: true,
      attempt: attempt.toJSON()
    };
  }

  /**
   * Finds an active attempt (STARTED or IN_PROGRESS) for a learner on a problem.
   * Checks in-memory store first, falls back to MySQL on process restart.
   * @param {string} problemId
   * @param {string} learnerId
   * @returns {Promise<Attempt|null>}
   */
  async findActiveAttempt(problemId, learnerId) {
    for (const attempt of this.attemptsStore.values()) {
      if (
        attempt.problemId === problemId &&
        attempt.learnerId === learnerId &&
        attempt.canSubmit()
      ) {
        return attempt;
      }
    }

    // Check MySQL if not found in active in-memory store
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(
          `SELECT * FROM attempts 
           WHERE problem_id = ? AND learner_id = ? AND status IN ('STARTED', 'IN_PROGRESS')
           ORDER BY attempt_number DESC LIMIT 1`,
          [problemId, learnerId]
        );
        if (rows && rows.length > 0) {
          const row = rows[0];
          const att = new Attempt({
            id: row.id,
            problemId: row.problem_id,
            learnerId: row.learner_id,
            attemptNumber: row.attempt_number,
            status: row.status,
            draftContent:
              typeof row.draft_content === 'string'
                ? JSON.parse(row.draft_content)
                : row.draft_content || {},
            startedAt: row.started_at,
            completedAt: row.completed_at,
            createdAt: row.created_at,
            updatedAt: row.updated_at
          });
          this.attemptsStore.set(att.id, att);
          return att;
        }
      }
    } catch (err) {
      console.warn('MySQL lookup failed in findActiveAttempt:', err.message);
    }

    return null;
  }

  /**
   * Counts total attempts created by a learner on a problem.
   * Merges in-memory count and MySQL records to ensure attempt numbers strictly increment across restarts.
   * @param {string} problemId
   * @param {string} learnerId
   * @returns {Promise<number>}
   */
  async countLearnerAttempts(problemId, learnerId) {
    let maxNum = 0;
    for (const attempt of this.attemptsStore.values()) {
      if (attempt.problemId === problemId && attempt.learnerId === learnerId) {
        if (attempt.attemptNumber > maxNum) maxNum = attempt.attemptNumber;
      }
    }

    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(
          `SELECT MAX(attempt_number) AS max_num FROM attempts WHERE problem_id = ? AND learner_id = ?`,
          [problemId, learnerId]
        );
        if (rows && rows.length > 0 && rows[0].max_num !== null) {
          const dbMax = Number(rows[0].max_num);
          if (dbMax > maxNum) maxNum = dbMax;
        }
      }
    } catch (err) {
      console.warn('MySQL lookup failed in countLearnerAttempts:', err.message);
    }

    return maxNum;
  }
}

module.exports = new AttemptService();
