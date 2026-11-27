const { EvaluationFeedback } = require('./EvaluationFeedback');

const EvaluatorType = Object.freeze({
  DETERMINISTIC: 'DETERMINISTIC',
  AI_GEMINI: 'AI_GEMINI',
  HYBRID: 'HYBRID'
});

const EvaluationStatus = Object.freeze({
  PENDING: 'PENDING',
  EVALUATING: 'EVALUATING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED'
});

class Evaluation {
  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} params.attemptId
   * @param {string} params.submissionId
   * @param {string} [params.evaluatorType=EvaluatorType.HYBRID]
   * @param {string} [params.status=EvaluationStatus.PENDING]
   * @param {number|null} [params.overallScore=null]
   * @param {string|null} [params.summary=null]
   * @param {EvaluationFeedback[]} [params.feedbacks=[]]
   * @param {Date|string|null} [params.evaluatedAt=null]
   * @param {Date|string} [params.createdAt]
   */
  constructor({
    id,
    attemptId,
    submissionId,
    evaluatorType = EvaluatorType.HYBRID,
    status = EvaluationStatus.PENDING,
    overallScore = null,
    summary = null,
    feedbacks = [],
    evaluatedAt = null,
    createdAt = new Date()
  }) {
    this.id = id;
    this.attemptId = attemptId;
    this.submissionId = submissionId;
    this.evaluatorType = evaluatorType;
    this.status = status;
    this.overallScore = overallScore !== null ? Number(overallScore) : null;
    this.summary = summary;
    this.feedbacks = feedbacks.map((f) => (f instanceof EvaluationFeedback ? f : new EvaluationFeedback(f)));
    this.evaluatedAt = evaluatedAt ? new Date(evaluatedAt) : null;
    this.createdAt = new Date(createdAt);

    this.validate();
  }

  validate() {
    if (!this.id) throw new Error('Evaluation id is required.');
    if (!this.attemptId) throw new Error('Attempt reference (attemptId) is required.');
    if (!this.submissionId) throw new Error('Submission reference (submissionId) is required.');
    if (!Object.values(EvaluatorType).includes(this.evaluatorType)) {
      throw new Error(`Unsupported evaluator type "${this.evaluatorType}".`);
    }
    if (!Object.values(EvaluationStatus).includes(this.status)) {
      throw new Error(`Unsupported evaluation status "${this.status}".`);
    }
  }

  /**
   * Adds an evaluation feedback item and recalculates overall score.
   * @param {EvaluationFeedback|Object} feedback
   */
  addFeedback(feedback) {
    const item = feedback instanceof EvaluationFeedback ? feedback : new EvaluationFeedback(feedback);
    item.evaluationId = this.id;
    this.feedbacks.push(item);
    this.calculateOverallScore();
  }

  calculateOverallScore() {
    if (this.feedbacks.length === 0) {
      this.overallScore = null;
      return null;
    }
    const sum = this.feedbacks.reduce((acc, curr) => acc + curr.score, 0);
    this.overallScore = Math.round((sum / this.feedbacks.length) * 10) / 10;
    return this.overallScore;
  }

  markCompleted(summary) {
    this.status = EvaluationStatus.COMPLETED;
    this.summary = summary || this.summary || 'Evaluation completed.';
    this.evaluatedAt = new Date();
    this.calculateOverallScore();
  }

  markFailed(errorMessage) {
    this.status = EvaluationStatus.FAILED;
    this.summary = `Evaluation failed: ${errorMessage}`;
    this.evaluatedAt = new Date();
  }

  toJSON() {
    return {
      id: this.id,
      attemptId: this.attemptId,
      submissionId: this.submissionId,
      evaluatorType: this.evaluatorType,
      status: this.status,
      overallScore: this.overallScore,
      summary: this.summary,
      feedbacks: this.feedbacks.map((f) => f.toJSON()),
      evaluatedAt: this.evaluatedAt ? this.evaluatedAt.toISOString() : null,
      createdAt: this.createdAt.toISOString()
    };
  }
}

module.exports = {
  Evaluation,
  EvaluatorType,
  EvaluationStatus
};
