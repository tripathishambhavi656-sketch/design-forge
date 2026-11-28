const express = require('express');
const router = express.Router();
const problemService = require('../services/problemService');
const attemptService = require('../services/attemptService');
const { optionalAuth } = require('../middleware/auth');

/**
 * GET /api/problems
 * Returns list of available LLD practice problems.
 */
router.get('/', async (req, res, next) => {
  try {
    const problems = await problemService.getAllProblems();
    res.status(200).json({
      success: true,
      count: problems.length,
      data: problems
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/problems/:problemId/attempts
 * Retrieves attempt history for a specific problem and learner.
 */
router.get('/:problemId/attempts', optionalAuth, async (req, res, next) => {
  try {
    const { problemId } = req.params;
    if (!problemId || problemId.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Problem identifier parameter is required.'
      });
    }

    const problem = await problemService.getProblemByIdOrSlug(problemId);
    if (!problem) {
      return res.status(404).json({
        success: false,
        error: `Problem with identifier "${problemId}" was not found.`
      });
    }

    // Server-enforced identity: Authenticated user ID takes strict precedence
    const learnerId = req.user
      ? req.user.id
      : (req.headers['x-learner-id'] || req.query.learnerId || 'guest_learner');
    const attempts = await attemptService.getAttemptsForProblem(problem.id, learnerId);

    res.status(200).json({
      success: true,
      count: attempts.length,
      data: attempts
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/problems/:problemId/attempts
 * Starts a new practice attempt (or retrieves existing active attempt) for a problem.
 * Supports forceNew=true to start a fresh iteration / retry.
 */
router.post('/:problemId/attempts', optionalAuth, async (req, res, next) => {
  try {
    const { problemId } = req.params;
    // Server-enforced identity: Authenticated user ID takes strict precedence
    const learnerId = req.user
      ? req.user.id
      : (req.headers['x-learner-id'] || req.body?.learnerId || 'guest_learner');
    const userId = req.user ? req.user.id : null;
    const forceNew = req.body?.forceNew === true || req.query.forceNew === 'true';

    const result = await attemptService.createAttempt({
      problemIdOrSlug: problemId,
      learnerId,
      userId,
      forceNew
    });

    res.status(result.isNew ? 201 : 200).json({
      success: true,
      isNew: result.isNew,
      message: result.isNew
        ? 'New practice session started successfully.'
        : 'Active practice session retrieved.',
      data: result.attempt,
      problem: result.problem
    });
  } catch (error) {
    if (error.message.includes('does not exist')) {
      return res.status(404).json({
        success: false,
        error: error.message
      });
    }
    next(error);
  }
});

/**
 * GET /api/problems/:idOrSlug
 * Returns full details for a single LLD problem by its id or slug.
 */
router.get('/:idOrSlug', async (req, res, next) => {
  try {
    const { idOrSlug } = req.params;
    if (!idOrSlug || idOrSlug.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Problem identifier parameter is required.'
      });
    }

    const problem = await problemService.getProblemByIdOrSlug(idOrSlug);

    if (!problem) {
      return res.status(404).json({
        success: false,
        error: `Problem with identifier "${idOrSlug}" was not found.`
      });
    }

    res.status(200).json({
      success: true,
      data: problem
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
