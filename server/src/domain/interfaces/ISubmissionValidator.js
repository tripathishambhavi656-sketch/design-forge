/**
 * Submission Validator Interface / Contract
 * Defines contract for validating candidate submissions deterministically before evaluation.
 */
class ISubmissionValidator {
  /**
   * Validates a submission payload.
   * @param {Object} content
   * @param {string} formatType
   * @returns {{ isValid: boolean, errors: string[] }}
   */
  validate(content, formatType) {
    throw new Error('ISubmissionValidator.validate() must be implemented.');
  }
}

module.exports = ISubmissionValidator;
