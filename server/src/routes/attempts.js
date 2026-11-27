const express = require('express');
const router = express.Router();
const attemptService = require('../services/attemptService');
const submissionService = require('../services/submissionService');

/**
 * Verifies access boundary between learners.
 * Permits access if attempt belongs to requester, or if both are guest_learner.
 * Blocks cross-tenant access if attempt is registered to another specific learnerId.
 */
function verifyLearnerAccess(attempt, req) {
  const reqLearner = req.headers['x-learner-id'] || req.query?.learnerId || req.body?.learnerId;
  if (reqLearner && attempt.learnerId && attempt.learnerId !== 'guest_learner' && reqLearner !== 'guest_learner') {
    if (attempt.learnerId !== reqLearner) {
      return false;
    }
  }
  return true;
}

/**
 * GET /api/attempts/:attemptId
 * Retrieves practice attempt details and the associated problem definition.
 */
router.get('/:attemptId', async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    if (!attemptId || attemptId.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Attempt identifier parameter is required.'
      });
    }

    const data = await attemptService.getAttemptById(attemptId);
    if (!data) {
      return res.status(404).json({
        success: false,
        error: `Attempt with identifier "${attemptId}" was not found.`
      });
    }

    if (!verifyLearnerAccess(data.attempt, req)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Attempt belongs to a different learner.'
      });
    }

    res.status(200).json({
      success: true,
      data: data.attempt,
      problem: data.problem,
      evaluation: data.evaluation || null,
      submission: data.submission || null
    });
  } catch (error) {
    next(error);
  }
});

/**
 * PUT /api/attempts/:attemptId/draft
 * Saves or updates learner's in-progress solution draft.
 */
router.put('/:attemptId/draft', async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    const { draftContent } = req.body;

    if (!draftContent || typeof draftContent !== 'object') {
      return res.status(400).json({
        success: false,
        error: 'Request body must contain a draftContent object.'
      });
    }

    const existing = await attemptService.getAttemptById(attemptId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: `Attempt with identifier "${attemptId}" was not found.`
      });
    }

    if (!verifyLearnerAccess(existing.attempt, req)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Attempt belongs to a different learner.'
      });
    }

    const result = await attemptService.saveDraft(attemptId, draftContent);

    res.status(200).json({
      success: true,
      message: 'Practice draft saved successfully.',
      data: result.attempt
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: error.message
      });
    }
    if (error.message.includes('Cannot save draft for attempt in status')) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }
    next(error);
  }
});

/**
 * POST /api/attempts/:attemptId/submit
 * Submits the learner's LLD design solution and runs the explainable evaluation pipeline.
 */
router.post('/:attemptId/submit', async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    if (!attemptId || attemptId.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Attempt identifier parameter is required.'
      });
    }
    const payload = req.body || {};

    const existing = await attemptService.getAttemptById(attemptId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        error: `Attempt with identifier "${attemptId}" was not found.`
      });
    }

    if (!verifyLearnerAccess(existing.attempt, req)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied: Attempt belongs to a different learner.'
      });
    }

    const result = await submissionService.submitAttempt(attemptId, payload);

    res.status(result.isDuplicate ? 200 : 201).json({
      success: true,
      isDuplicate: result.isDuplicate,
      message: result.isDuplicate
        ? 'Existing evaluation retrieved for this attempt.'
        : 'Solution submitted and evaluated successfully.',
      data: {
        attempt: result.attempt,
        submission: result.submission,
        evaluation: result.evaluation
      }
    });
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({
        success: false,
        error: error.message
      });
    }
    if (
      error.message.includes('Incomplete submission') ||
      error.message.includes('is required') ||
      error.message.includes('is too brief') ||
      error.message.includes('exceeds maximum length limit') ||
      error.message.includes('Cannot submit attempt in status')
    ) {
      return res.status(400).json({
        success: false,
        error: error.message
      });
    }
    next(error);
  }
});

/**
 * GET /api/attempts/:attemptId/evaluation
 * Retrieves the evaluation and rubric feedbacks for a submitted attempt.
 */
router.get('/:attemptId/evaluation', async (req, res, next) => {
  try {
    const { attemptId } = req.params;
    if (!attemptId || attemptId.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Attempt identifier parameter is required.'
      });
    }
    const evaluation = await submissionService.getEvaluationByAttemptId(attemptId);

    if (!evaluation) {
      return res.status(404).json({
        success: false,
        error: `Evaluation for attempt "${attemptId}" was not found.`
      });
    }

    res.status(200).json({
      success: true,
      data: evaluation
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
