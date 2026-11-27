/**
 * Submission Domain Entity
 * Encapsulates the learner's submitted solution artifacts.
 * Designed to support extensible submission formats (text design, diagrams, code).
 */

const SubmissionFormat = Object.freeze({
  TEXT_DESIGN: 'TEXT_DESIGN',
  CLASS_DIAGRAM: 'CLASS_DIAGRAM',
  CODE_IMPLEMENTATION: 'CODE_IMPLEMENTATION'
});

class Submission {
  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} params.attemptId
   * @param {string} [params.formatType=SubmissionFormat.TEXT_DESIGN]
   * @param {Object} params.content - The payload depending on formatType
   * @param {Date|string} [params.submittedAt]
   * @param {Date|string} [params.createdAt]
   */
  constructor({
    id,
    attemptId,
    formatType = SubmissionFormat.TEXT_DESIGN,
    content,
    submittedAt = new Date(),
    createdAt = new Date()
  }) {
    this.id = id;
    this.attemptId = attemptId;
    this.formatType = formatType;
    this.content = content;
    this.submittedAt = new Date(submittedAt);
    this.createdAt = new Date(createdAt);

    this.validate();
  }

  validate() {
    if (!this.id) throw new Error('Submission id is required.');
    if (!this.attemptId) throw new Error('Attempt reference (attemptId) is required.');
    if (!Object.values(SubmissionFormat).includes(this.formatType)) {
      throw new Error(`Unsupported submission format "${this.formatType}".`);
    }
    if (!this.content || typeof this.content !== 'object') {
      throw new Error('Submission content must be a valid non-empty object.');
    }

    // Format-specific deterministic validation
    if (this.formatType === SubmissionFormat.TEXT_DESIGN) {
      this.validateTextDesignContent(this.content);
    }
  }

  /**
   * Validates deterministic completeness of a text-based LLD design submission.
   * Ensures essential design evidence is provided for evaluation.
   * @param {Object} content
   */
  validateTextDesignContent(content) {
    const requiredSections = [
      { key: 'requirementsUnderstanding', label: 'Requirements & Assumptions' },
      { key: 'classesAndResponsibilities', label: 'Classes & Responsibilities' },
      { key: 'relationshipsAndInterfaces', label: 'Relationships & Interfaces' },
      { key: 'designReasoning', label: 'Design Reasoning & Trade-offs' }
    ];

    for (const { key, label } of requiredSections) {
      const val = content[key];
      if (!val || typeof val !== 'string' || val.trim().length === 0) {
        throw new Error(`Incomplete submission: "${label}" section is required.`);
      }
      if (val.trim().length < 20) {
        throw new Error(`Submission section "${label}" is too brief to evaluate (minimum 20 characters required).`);
      }
      if (val.length > 20000) {
        throw new Error(`Submission section "${label}" exceeds maximum length limit (20,000 characters).`);
      }
    }
  }

  toJSON() {
    return {
      id: this.id,
      attemptId: this.attemptId,
      formatType: this.formatType,
      content: this.content,
      submittedAt: this.submittedAt.toISOString(),
      createdAt: this.createdAt.toISOString()
    };
  }
}

module.exports = {
  Submission,
  SubmissionFormat
};
