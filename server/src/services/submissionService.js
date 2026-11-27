const crypto = require('crypto');
const { Submission, SubmissionFormat } = require('../domain/Submission');
const { Evaluation, EvaluationStatus } = require('../domain/Evaluation');
const HybridEvaluator = require('./evaluators/HybridEvaluator');
const attemptService = require('./attemptService');
const problemService = require('./problemService');
const { getPool, testDbConnection } = require('../database/db');

/**
 * Submission Service
 * Orchestrates the submission lifecycle: deterministic content validation, persistence,
 * state machine transitions, hybrid evaluation execution, and explainable feedback storage.
 */
class SubmissionService {
  constructor() {
    this.evaluator = new HybridEvaluator();
    /** @type {Map<string, Submission>} in-memory submissions cache */
    this.submissionsStore = new Map();
    /** @type {Map<string, Evaluation>} in-memory evaluations cache indexed by attemptId */
    this.evaluationsStore = new Map();
  }

  /**
   * Submits an LLD solution for an active practice attempt and runs the evaluation pipeline.
   * @param {string} attemptId
   * @param {Object} [payload] - Optional explicit content; if omitted, uses attempt's saved draft
   * @returns {Promise<{ submission: Object, evaluation: Object, attempt: Object }>}
   */
  async submitAttempt(attemptId, payload) {
    if (!attemptId || typeof attemptId !== 'string') {
      throw new Error('Attempt identifier is required.');
    }

    const data = await attemptService.getAttemptById(attemptId);
    if (!data) {
      throw new Error(`Attempt with identifier "${attemptId}" was not found.`);
    }

    const attempt = attemptService.attemptsStore.get(attemptId);
    if (!attempt) {
      throw new Error(`Attempt "${attemptId}" instance not loaded.`);
    }

    // Idempotency check: if already evaluated/completed, return existing result
    const existingEvaluation = this.evaluationsStore.get(attemptId) || await this.getEvaluationByAttemptId(attemptId);
    if (existingEvaluation && existingEvaluation.status === EvaluationStatus.COMPLETED) {
      const existingSubmission = await this.getSubmissionByAttemptId(attemptId);
      return {
        isDuplicate: true,
        attempt: attempt.toJSON(),
        submission: existingSubmission ? (existingSubmission.toJSON ? existingSubmission.toJSON() : existingSubmission) : null,
        evaluation: existingEvaluation.toJSON ? existingEvaluation.toJSON() : existingEvaluation
      };
    }

    if (!attempt.canSubmit()) {
      throw new Error(
        `Cannot submit attempt in status "${attempt.status}". Attempt is already submitted or closed.`
      );
    }

    // Determine content to submit: payload or current draft content
    const contentToSubmit = payload?.content || attempt.draftContent || {};

    // 1. Create and deterministically validate Submission domain entity
    const submissionId = `sub-${crypto.randomUUID()}`;
    const submission = new Submission({
      id: submissionId,
      attemptId: attempt.id,
      formatType: SubmissionFormat.TEXT_DESIGN,
      content: contentToSubmit,
      submittedAt: new Date()
    });

    // 2. Persist Submission in memory
    this.submissionsStore.set(submission.id, submission);

    // 3. Update attempt state machine
    attempt.markSubmitted();
    attempt.markEvaluating();

    // 4. Persist to MySQL if available
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        await pool.execute(
          `INSERT INTO submissions (id, attempt_id, format_type, content, submitted_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            submission.id,
            submission.attemptId,
            submission.formatType,
            JSON.stringify(submission.content),
            submission.submittedAt,
            submission.createdAt
          ]
        );
        await pool.execute(
          `UPDATE attempts SET status = ?, updated_at = ? WHERE id = ?`,
          [attempt.status, attempt.updatedAt, attempt.id]
        );
      }
    } catch (err) {
      console.warn('MySQL persist failed for submission, operating in-memory:', err.message);
    }

    // 5. Execute evaluation pipeline
    let evaluation;
    try {
      evaluation = await this.evaluator.evaluate(submission, data.problem);
      attempt.markCompleted();
    } catch (evalError) {
      console.error('Evaluator failed unexpectedly:', evalError);
      evaluation = new Evaluation({
        id: `eval-${Date.now()}`,
        attemptId: attempt.id,
        submissionId: submission.id
      });
      evaluation.markFailed(evalError.message);
    }

    // 6. Store evaluation result
    this.evaluationsStore.set(attempt.id, evaluation);

    // 7. Persist evaluation and feedbacks to MySQL if available
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        await pool.execute(
          `INSERT INTO evaluations (id, attempt_id, submission_id, evaluator_type, status, overall_score, summary, evaluated_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            evaluation.id,
            evaluation.attemptId,
            evaluation.submissionId,
            evaluation.evaluatorType,
            evaluation.status,
            evaluation.overallScore,
            evaluation.summary,
            evaluation.evaluatedAt,
            evaluation.createdAt
          ]
        );

        for (const fb of evaluation.feedbacks) {
          await pool.execute(
            `INSERT INTO evaluation_feedbacks (id, evaluation_id, criterion, score, evidence, concern, suggestion, confidence, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              `fb-${crypto.randomUUID()}`,
              evaluation.id,
              fb.criterion,
              fb.score,
              fb.evidence,
              fb.concern,
              fb.suggestion,
              fb.confidence,
              fb.createdAt
            ]
          );
        }

        await pool.execute(
          `UPDATE attempts SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?`,
          [attempt.status, attempt.completedAt, attempt.updatedAt, attempt.id]
        );
      }
    } catch (err) {
      console.warn('MySQL persist failed for evaluation, operating in-memory:', err.message);
    }

    return {
      isDuplicate: false,
      attempt: attempt.toJSON(),
      submission: submission.toJSON(),
      evaluation: evaluation.toJSON()
    };
  }

  /**
   * Retrieves evaluation for a given attempt.
   * Checks in-memory store first, falls back to MySQL database if available.
   * @param {string} attemptId
   * @returns {Promise<Object|null>}
   */
  async getEvaluationByAttemptId(attemptId) {
    if (!attemptId) return null;
    let evaluation = this.evaluationsStore.get(attemptId);
    if (!evaluation) {
      try {
        const dbHealth = await testDbConnection();
        if (dbHealth.isConnected) {
          const pool = getPool();
          const [rows] = await pool.query(`SELECT * FROM evaluations WHERE attempt_id = ? LIMIT 1`, [attemptId]);
          if (rows && rows.length > 0) {
            const row = rows[0];
            const [fbRows] = await pool.query(`SELECT * FROM evaluation_feedbacks WHERE evaluation_id = ?`, [row.id]);
            evaluation = new Evaluation({
              id: row.id,
              attemptId: row.attempt_id,
              submissionId: row.submission_id,
              evaluatorType: row.evaluator_type,
              status: row.status,
              overallScore: row.overall_score !== null ? Number(row.overall_score) : null,
              summary: row.summary,
              feedbacks: fbRows.map((fb) => ({
                id: fb.id,
                criterion: fb.criterion,
                score: Number(fb.score),
                evidence: fb.evidence,
                concern: fb.concern,
                suggestion: fb.suggestion,
                confidence: Number(fb.confidence)
              })),
              evaluatedAt: row.evaluated_at,
              createdAt: row.created_at
            });
            this.evaluationsStore.set(attemptId, evaluation);
          }
        }
      } catch (err) {
        console.warn('MySQL lookup failed for evaluation:', err.message);
      }
    }
    return evaluation ? evaluation.toJSON() : null;
  }

  /**
   * Retrieves submission for a given attempt.
   * Checks in-memory store first, falls back to MySQL database if available.
   * @param {string} attemptId
   * @returns {Promise<Object|null>}
   */
  async getSubmissionByAttemptId(attemptId) {
    if (!attemptId) return null;
    for (const sub of this.submissionsStore.values()) {
      if (sub.attemptId === attemptId) {
        return sub.toJSON();
      }
    }
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(`SELECT * FROM submissions WHERE attempt_id = ? LIMIT 1`, [attemptId]);
        if (rows && rows.length > 0) {
          const row = rows[0];
          const sub = new Submission({
            id: row.id,
            attemptId: row.attempt_id,
            formatType: row.format_type,
            content: typeof row.content === 'string' ? JSON.parse(row.content) : row.content,
            submittedAt: row.submitted_at,
            createdAt: row.created_at
          });
          this.submissionsStore.set(sub.id, sub);
          return sub.toJSON();
        }
      }
    } catch (err) {
      console.warn('MySQL lookup failed for submission:', err.message);
    }
    return null;
  }
}

module.exports = new SubmissionService();
