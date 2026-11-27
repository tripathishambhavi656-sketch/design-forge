/**
 * Evaluation Feedback Value Object
 * Represents actionable, explainable feedback on an individual LLD criterion.
 */

const EvaluationCriterion = Object.freeze({
  REQUIREMENT_COVERAGE: 'REQUIREMENT_COVERAGE',
  CLASS_RESPONSIBILITIES: 'CLASS_RESPONSIBILITIES',
  COUPLING_AND_COHESION: 'COUPLING_AND_COHESION',
  ENCAPSULATION_AND_INTERFACES: 'ENCAPSULATION_AND_INTERFACES',
  EXTENSIBILITY_AND_PATTERNS: 'EXTENSIBILITY_AND_PATTERNS',
  DESIGN_TRADE_OFFS: 'DESIGN_TRADE_OFFS'
});

class EvaluationFeedback {
  /**
   * @param {Object} params
   * @param {string} [params.id]
   * @param {string} [params.evaluationId]
   * @param {string} params.criterion - Core LLD dimension
   * @param {number} params.score - Score 0 to 100
   * @param {string} params.evidence - Direct quotes/references from the submission
   * @param {string} params.concern - Specific weakness, smell, or flaw identified
   * @param {string} params.suggestion - Actionable guidance for the learner's next retry
   * @param {number} [params.confidence=1.0] - Confidence factor between 0.0 and 1.0
   * @param {Date|string} [params.createdAt]
   */
  constructor({
    id,
    evaluationId,
    criterion,
    score,
    evidence,
    concern,
    suggestion,
    confidence = 1.0,
    createdAt = new Date()
  }) {
    this.id = id;
    this.evaluationId = evaluationId;
    this.criterion = criterion;
    this.score = Number(score);
    this.evidence = evidence;
    this.concern = concern;
    this.suggestion = suggestion;
    this.confidence = Number(confidence);
    this.createdAt = new Date(createdAt);

    this.validate();
  }

  validate() {
    if (!this.criterion || typeof this.criterion !== 'string') {
      throw new Error('Evaluation feedback criterion is required.');
    }
    if (isNaN(this.score) || this.score < 0 || this.score > 100) {
      throw new Error(`Score must be a number between 0 and 100. Received: ${this.score}`);
    }
    if (!this.evidence || typeof this.evidence !== 'string' || this.evidence.trim().length === 0) {
      throw new Error('Feedback must point to concrete evidence in the solution.');
    }
    if (!this.suggestion || typeof this.suggestion !== 'string' || this.suggestion.trim().length === 0) {
      throw new Error('Feedback must provide actionable improvement suggestions.');
    }
    if (isNaN(this.confidence) || this.confidence < 0 || this.confidence > 1) {
      throw new Error('Confidence must be between 0.0 and 1.0.');
    }
  }

  toJSON() {
    return {
      id: this.id,
      evaluationId: this.evaluationId,
      criterion: this.criterion,
      score: this.score,
      evidence: this.evidence,
      concern: this.concern || null,
      suggestion: this.suggestion,
      confidence: this.confidence,
      createdAt: this.createdAt.toISOString()
    };
  }
}

module.exports = {
  EvaluationFeedback,
  EvaluationCriterion
};
