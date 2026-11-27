const express = require('express');
const router = express.Router();
const problemService = require('../services/problemService');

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
