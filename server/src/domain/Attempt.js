/**
 * Attempt Domain Entity
 * Encapsulates a learner's practice session lifecycle for a specific LLD problem.
 */

const AttemptStatus = Object.freeze({
  STARTED: 'STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  SUBMITTED: 'SUBMITTED',
  EVALUATING: 'EVALUATING',
  COMPLETED: 'COMPLETED',
  ABANDONED: 'ABANDONED'
});

// Allowed state transitions for attempt lifecycle
const ALLOWED_TRANSITIONS = {
  [AttemptStatus.STARTED]: [AttemptStatus.IN_PROGRESS, AttemptStatus.SUBMITTED, AttemptStatus.ABANDONED],
  [AttemptStatus.IN_PROGRESS]: [AttemptStatus.SUBMITTED, AttemptStatus.ABANDONED],
  [AttemptStatus.SUBMITTED]: [AttemptStatus.EVALUATING, AttemptStatus.ABANDONED],
  [AttemptStatus.EVALUATING]: [AttemptStatus.COMPLETED, AttemptStatus.SUBMITTED], // retry allowed if eval fails
  [AttemptStatus.COMPLETED]: [], // Terminal state
  [AttemptStatus.ABANDONED]: []  // Terminal state
};

class Attempt {
  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} params.problemId
   * @param {string} params.learnerId
   * @param {number} [params.attemptNumber=1]
   * @param {string} [params.status=AttemptStatus.STARTED]
   * @param {Object|null} [params.draftContent=null]
   * @param {Date|string} [params.startedAt]
   * @param {Date|string|null} [params.completedAt=null]
   * @param {Date|string} [params.createdAt]
   * @param {Date|string} [params.updatedAt]
   */
  constructor({
    id,
    problemId,
    learnerId,
    userId = null,
    attemptNumber = 1,
    status = AttemptStatus.STARTED,
    draftContent = null,
    startedAt = new Date(),
    completedAt = null,
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.id = id;
    this.problemId = problemId;
    this.learnerId = learnerId;
    this.userId = userId || (learnerId && learnerId.startsWith('usr-') ? learnerId : null);
    this.attemptNumber = attemptNumber;
    this.status = status;
    this.draftContent = draftContent;
    this.startedAt = new Date(startedAt);
    this.completedAt = completedAt ? new Date(completedAt) : null;
    this.createdAt = new Date(createdAt);
    this.updatedAt = new Date(updatedAt);

    this.validate();
  }

  validate() {
    if (!this.id) throw new Error('Attempt id is required.');
    if (!this.problemId) throw new Error('Problem reference (problemId) is required.');
    if (!this.learnerId) throw new Error('Learner reference (learnerId) is required.');
    if (typeof this.attemptNumber !== 'number' || this.attemptNumber < 1) {
      throw new Error('Attempt number must be a positive integer.');
    }
    if (!Object.values(AttemptStatus).includes(this.status)) {
      throw new Error(`Invalid status "${this.status}".`);
    }
  }

  /**
   * Transitions attempt to a new status following valid lifecycle rules.
   * @param {string} nextStatus
   */
  transitionTo(nextStatus) {
    if (!Object.values(AttemptStatus).includes(nextStatus)) {
      throw new Error(`Invalid status "${nextStatus}".`);
    }

    if (this.status === nextStatus) {
      return; // No-op
    }

    const allowedNext = ALLOWED_TRANSITIONS[this.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      throw new Error(`Illegal state transition from ${this.status} to ${nextStatus}.`);
    }

    this.status = nextStatus;
    this.updatedAt = new Date();

    if (nextStatus === AttemptStatus.COMPLETED) {
      this.completedAt = new Date();
    }
  }

  canSubmit() {
    return this.status === AttemptStatus.STARTED || this.status === AttemptStatus.IN_PROGRESS;
  }

  /**
   * Saves or updates in-progress draft content and transitions status to IN_PROGRESS.
   * @param {Object} content
   */
  saveDraft(content) {
    if (!this.canSubmit()) {
      throw new Error(`Cannot save draft for attempt in status "${this.status}". Only active attempts can be modified.`);
    }
    if (!content || typeof content !== 'object') {
      throw new Error('Draft content must be a valid object.');
    }
    this.draftContent = content;
    this.updatedAt = new Date();
    if (this.status === AttemptStatus.STARTED) {
      this.status = AttemptStatus.IN_PROGRESS;
    }
  }

  markInProgress() {
    this.transitionTo(AttemptStatus.IN_PROGRESS);
  }

  markSubmitted() {
    this.transitionTo(AttemptStatus.SUBMITTED);
  }

  markEvaluating() {
    this.transitionTo(AttemptStatus.EVALUATING);
  }

  markCompleted() {
    this.transitionTo(AttemptStatus.COMPLETED);
  }

  markAbandoned() {
    this.transitionTo(AttemptStatus.ABANDONED);
  }

  toJSON() {
    return {
      id: this.id,
      problemId: this.problemId,
      learnerId: this.learnerId,
      userId: this.userId || null,
      attemptNumber: this.attemptNumber,
      status: this.status,
      draftContent: this.draftContent || null,
      startedAt: this.startedAt.toISOString(),
      completedAt: this.completedAt ? this.completedAt.toISOString() : null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = {
  Attempt,
  AttemptStatus
};
