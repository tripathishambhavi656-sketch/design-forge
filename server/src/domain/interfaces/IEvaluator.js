/**
 * Evaluator Strategy Interface / Contract
 * Allows deterministic rules, LLMs (Gemini), or future human reviewers to implement
 * a uniform evaluation interface without changing the submission workflow.
 */
class IEvaluator {
  /**
   * Evaluates a submission against a problem and rubric set.
   * @param {import('../Submission').Submission} submission
   * @param {import('../Problem')} problem
   * @returns {Promise<import('../Evaluation').Evaluation>}
   */
  async evaluate(submission, problem) {
    throw new Error('IEvaluator.evaluate() must be implemented.');
  }
}

module.exports = IEvaluator;
