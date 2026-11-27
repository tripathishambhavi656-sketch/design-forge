/**
 * Problem Domain Entity
 * Represents a Low-Level Design (LLD) practice challenge.
 */
class Problem {
  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} params.slug
   * @param {string} params.title
   * @param {string} params.description
   * @param {'EASY'|'MEDIUM'|'HARD'} [params.difficulty='MEDIUM']
   * @param {string} [params.category='OBJECT_ORIENTED_DESIGN']
   * @param {string[]} [params.requirements=[]]
   * @param {string[]} [params.constraints=[]]
   * @param {Object[]} [params.evaluationRubrics=[]]
   * @param {Date|string} [params.createdAt]
   * @param {Date|string} [params.updatedAt]
   */
  constructor({
    id,
    slug,
    title,
    description,
    difficulty = 'MEDIUM',
    category = 'OBJECT_ORIENTED_DESIGN',
    requirements = [],
    constraints = [],
    evaluationRubrics = [],
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    this.id = id;
    this.slug = slug;
    this.title = title;
    this.description = description;
    this.difficulty = difficulty;
    this.category = category;
    this.requirements = Array.isArray(requirements) ? requirements : [];
    this.constraints = Array.isArray(constraints) ? constraints : [];
    this.evaluationRubrics = Array.isArray(evaluationRubrics) ? evaluationRubrics : [];
    this.createdAt = new Date(createdAt);
    this.updatedAt = new Date(updatedAt);

    this.validate();
  }

  validate() {
    if (!this.id || typeof this.id !== 'string') {
      throw new Error('Problem id is required and must be a string.');
    }
    if (!this.title || typeof this.title !== 'string' || this.title.trim().length === 0) {
      throw new Error('Problem title is required.');
    }
    if (!this.description || typeof this.description !== 'string' || this.description.trim().length === 0) {
      throw new Error('Problem description is required.');
    }
    if (!Array.isArray(this.requirements) || this.requirements.length === 0) {
      throw new Error('Problem must have at least one requirement.');
    }
    const validDifficulties = ['EASY', 'MEDIUM', 'HARD'];
    if (!validDifficulties.includes(this.difficulty)) {
      throw new Error(`Invalid difficulty "${this.difficulty}". Must be one of: ${validDifficulties.join(', ')}`);
    }
  }

  toJSON() {
    return {
      id: this.id,
      slug: this.slug,
      title: this.title,
      description: this.description,
      difficulty: this.difficulty,
      category: this.category,
      requirements: this.requirements,
      constraints: this.constraints,
      evaluationRubrics: this.evaluationRubrics,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = Problem;
