const express = require('express');
const router = express.Router();
const attemptService = require('../services/attemptService');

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

    res.status(200).json({
      success: true,
      data: data.attempt,
      problem: data.problem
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

module.exports = router;
