const { seedProblems } = require('../data/seedProblems');
const { getPool, testDbConnection } = require('../database/db');
const Problem = require('../domain/Problem');

/**
 * Problem Service
 * Orchestrates retrieval of problem definitions with seamless fallback to in-memory seed catalog
 * when the MySQL database is offline or not yet initialized.
 */
class ProblemService {
  /**
   * Retrieves all available problems in summary form.
   * @returns {Promise<Object[]>}
   */
  async getAllProblems() {
    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(`
          SELECT id, slug, title, description, difficulty, category, 
                 JSON_LENGTH(requirements) AS requirements_count,
                 created_at, updated_at
          FROM problems
          ORDER BY 
            CASE difficulty 
              WHEN 'EASY' THEN 1 
              WHEN 'MEDIUM' THEN 2 
              WHEN 'HARD' THEN 3 
              ELSE 4 
            END, title ASC
        `);

        if (rows && rows.length > 0) {
          return rows.map((row) => ({
            id: row.id,
            slug: row.slug,
            title: row.title,
            description: row.description,
            difficulty: row.difficulty,
            category: row.category,
            requirementsCount: row.requirements_count,
            createdAt: row.created_at,
            updatedAt: row.updated_at
          }));
        }
      }
    } catch (err) {
      console.warn('Database query failed in getAllProblems, falling back to seed catalog:', err.message);
    }

    // Fallback to validated in-memory problem catalog sorted by difficulty
    const difficultyOrder = { EASY: 1, MEDIUM: 2, HARD: 3 };
    const sorted = [...seedProblems].sort((a, b) => {
      const diffA = difficultyOrder[a.difficulty] || 99;
      const diffB = difficultyOrder[b.difficulty] || 99;
      if (diffA !== diffB) return diffA - diffB;
      return a.title.localeCompare(b.title);
    });

    return sorted.map((prob) => ({
      id: prob.id,
      slug: prob.slug,
      title: prob.title,
      description: prob.description,
      difficulty: prob.difficulty,
      category: prob.category,
      requirementsCount: prob.requirements.length,
      createdAt: prob.createdAt,
      updatedAt: prob.updatedAt
    }));
  }

  /**
   * Retrieves full problem details by ID or slug.
   * @param {string} idOrSlug
   * @returns {Promise<Object|null>}
   */
  async getProblemByIdOrSlug(idOrSlug) {
    if (!idOrSlug || typeof idOrSlug !== 'string') {
      return null;
    }

    const trimmed = idOrSlug.trim();

    try {
      const dbHealth = await testDbConnection();
      if (dbHealth.isConnected) {
        const pool = getPool();
        const [rows] = await pool.query(
          `SELECT * FROM problems WHERE id = ? OR slug = ? LIMIT 1`,
          [trimmed, trimmed]
        );

        if (rows && rows.length > 0) {
          const row = rows[0];
          return new Problem({
            id: row.id,
            slug: row.slug,
            title: row.title,
            description: row.description,
            difficulty: row.difficulty,
            category: row.category,
            requirements: typeof row.requirements === 'string' ? JSON.parse(row.requirements) : row.requirements,
            constraints: typeof row.constraints === 'string' ? JSON.parse(row.constraints) : row.constraints,
            evaluationRubrics: typeof row.evaluation_rubrics === 'string' ? JSON.parse(row.evaluation_rubrics) : row.evaluation_rubrics,
            createdAt: row.created_at,
            updatedAt: row.updated_at
          }).toJSON();
        }
      }
    } catch (err) {
      console.warn('Database query failed in getProblemByIdOrSlug, falling back to seed catalog:', err.message);
    }

    // In-memory fallback
    const found = seedProblems.find(
      (prob) => prob.id.toLowerCase() === trimmed.toLowerCase() || prob.slug.toLowerCase() === trimmed.toLowerCase()
    );

    return found ? found.toJSON() : null;
  }
}

module.exports = new ProblemService();
