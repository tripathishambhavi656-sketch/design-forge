const IEvaluator = require('../../domain/interfaces/IEvaluator');
const { Evaluation, EvaluatorType } = require('../../domain/Evaluation');
const { EvaluationFeedback, EvaluationCriterion } = require('../../domain/EvaluationFeedback');

/**
 * Deterministic Evaluator
 * Evaluates candidate LLD submissions using structural heuristics, keyword analysis,
 * and design completeness criteria. Produces grounded, explainable feedback citing
 * real evidence directly from the candidate's solution.
 */
class DeterministicEvaluator extends IEvaluator {
  /**
   * @param {import('../../domain/Submission').Submission} submission
   * @param {import('../../domain/Problem')} problem
   * @returns {Promise<Evaluation>}
   */
  async evaluate(submission, problem) {
    const evaluation = new Evaluation({
      id: `eval-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      attemptId: submission.attemptId,
      submissionId: submission.id,
      evaluatorType: EvaluatorType.DETERMINISTIC
    });

    const content = submission.content || {};

    // 1. Evaluate Requirement Understanding
    const reqFeedback = this.evaluateRequirementCoverage(content.requirementsUnderstanding, problem);
    evaluation.addFeedback(reqFeedback);

    // 2. Evaluate Class Responsibilities
    const classFeedback = this.evaluateClassResponsibilities(content.classesAndResponsibilities);
    evaluation.addFeedback(classFeedback);

    // 3. Evaluate Coupling, Cohesion & Interfaces
    const interfaceFeedback = this.evaluateCouplingAndInterfaces(content.relationshipsAndInterfaces);
    evaluation.addFeedback(interfaceFeedback);

    // 4. Evaluate Extensibility & Design Patterns / Trade-offs
    const tradeOffFeedback = this.evaluateExtensibilityAndPatterns(content.designReasoning);
    evaluation.addFeedback(tradeOffFeedback);

    const overallScore = evaluation.calculateOverallScore();
    let summary = '';
    if (overallScore >= 80) {
      summary = 'Solid Low-Level Design with clean entity boundaries, well-articulated responsibilities, and clear abstractions.';
    } else if (overallScore >= 60) {
      summary = 'Workable LLD approach. Core entities are identified, but some responsibilities and interface abstractions require decoupling.';
    } else {
      summary = 'Foundational design requires improvement. Key domain abstractions, interface contracts, or trade-off reasoning are underdeveloped.';
    }

    evaluation.markCompleted(summary);
    return evaluation;
  }

  evaluateRequirementCoverage(text = '', problem) {
    const trimmed = text.trim();
    const length = trimmed.length;
    const hasAssumptions = /assum(e|ption)|scope|non-goal|boundary/i.test(trimmed);
    const mentionsCoreEntities = problem.requirements.some((req) => {
      const words = req.toLowerCase().split(/\s+/).filter((w) => w.length > 4);
      return words.some((w) => trimmed.toLowerCase().includes(w));
    });

    let score = 50;
    if (length > 100) score += 20;
    if (hasAssumptions) score += 15;
    if (mentionsCoreEntities) score += 15;

    const evidence = trimmed.substring(0, 150) + (trimmed.length > 150 ? '...' : '');
    const concern = !hasAssumptions
      ? 'Explicit assumptions, non-goals, or domain boundaries were not clearly stated.'
      : null;
    const suggestion = hasAssumptions
      ? 'Good coverage of requirements. Consider stating explicit edge cases such as concurrency peaks or invalid state recoveries.'
      : 'Clarify domain assumptions (e.g. concurrency scope, capacity limits) to narrow the problem boundary before modeling.';

    return new EvaluationFeedback({
      criterion: EvaluationCriterion.REQUIREMENT_COVERAGE,
      score: Math.min(score, 95),
      evidence: evidence || 'Requirements understanding provided.',
      concern,
      suggestion,
      confidence: 0.95
    });
  }

  evaluateClassResponsibilities(text = '') {
    const trimmed = text.trim();
    const classMatches = trimmed.match(/class\s+([A-Za-z0-9_]+)|([A-Za-z0-9_]+)\s*:/g) || [];
    const classCount = classMatches.length;
    const hasResponsibilities = /(manages|tracks|encapsulates|holds|delegates|calculates|handles|executes)/i.test(trimmed);
    const hasSingleResponsibility = /single responsibility|srp|separation/i.test(trimmed) || classCount >= 3;

    let score = 50;
    if (classCount >= 3) score += 20;
    else if (classCount >= 1) score += 10;
    if (hasResponsibilities) score += 15;
    if (hasSingleResponsibility) score += 15;

    const evidence = trimmed.substring(0, 160) + (trimmed.length > 160 ? '...' : '');
    let concern = null;
    let suggestion = 'Maintain clear separation of duties. Ensure managers only orchestrate and do not store internal entity state directly.';

    if (classCount < 3) {
      concern = 'Identified fewer than 3 domain classes, which may indicate overloaded god-class responsibilities.';
      suggestion = 'Decompose complex classes into smaller, focused entities (e.g. separate managers, value objects, and domain controllers).';
    } else if (!hasResponsibilities) {
      concern = 'Classes are named but their specific runtime responsibilities and methods are not clearly described.';
      suggestion = 'Explicitly list the primary duties and public interface methods for each domain class.';
    }

    return new EvaluationFeedback({
      criterion: EvaluationCriterion.CLASS_RESPONSIBILITIES,
      score: Math.min(score, 95),
      evidence: evidence || 'Classes and responsibilities provided.',
      concern,
      suggestion,
      confidence: 0.9
    });
  }

  evaluateCouplingAndInterfaces(text = '') {
    const trimmed = text.trim();
    const hasInterfaceKeyword = /interface|abstract|implements|contract|<[A-Za-z0-9_]+>/i.test(trimmed);
    const hasRelationships = /(has-a|is-a|composition|inheritance|aggregation|references|associat)/i.test(trimmed);

    let score = 50;
    if (hasInterfaceKeyword) score += 25;
    if (hasRelationships) score += 25;

    const evidence = trimmed.substring(0, 160) + (trimmed.length > 160 ? '...' : '');
    let concern = null;
    let suggestion = 'Clean relationship modeling. Favor composition over inheritance where behavior varies at runtime.';

    if (!hasInterfaceKeyword) {
      concern = 'No explicit interfaces or abstract contracts were identified, leading to potential tight coupling.';
      suggestion = 'Introduce interface abstractions (e.g. Strategy or Repository interfaces) to allow algorithm or hardware swapping without modifying clients.';
    } else if (!hasRelationships) {
      concern = 'Class relationships (has-a vs is-a) are ambiguous or not explicitly stated.';
      suggestion = 'Clearly document relationship cardinalities (e.g. 1-to-many composition between parent and child entities).';
    }

    return new EvaluationFeedback({
      criterion: EvaluationCriterion.ENCAPSULATION_AND_INTERFACES,
      score: Math.min(score, 95),
      evidence: evidence || 'Relationships and interfaces provided.',
      concern,
      suggestion,
      confidence: 0.9
    });
  }

  evaluateExtensibilityAndPatterns(text = '') {
    const trimmed = text.trim();
    const patternMatches = trimmed.match(/(strategy|factory|state|observer|singleton|decorator|adapter|facade|builder)\s+pattern/gi) || [];
    const hasTradeOffs = /trade-off|concurrency|performance|memory|scal|extensib|lock|race/i.test(trimmed);

    let score = 50;
    if (patternMatches.length > 0) score += 25;
    if (hasTradeOffs) score += 25;

    const evidence = trimmed.substring(0, 160) + (trimmed.length > 160 ? '...' : '');
    let concern = null;
    let suggestion = 'Solid architectural reasoning. Ensure pattern abstractions do not introduce unnecessary indirection for simple logic.';

    if (patternMatches.length === 0) {
      concern = 'No design patterns were explicitly applied to handle anticipated variations.';
      suggestion = 'Identify parts of the domain likely to change (e.g. pricing rules, dispatch algorithms, or state flows) and apply appropriate GoF design patterns.';
    } else if (!hasTradeOffs) {
      concern = 'Patterns are named, but technical trade-offs (e.g. in-memory vs DB lookups, concurrency locks) are not evaluated.';
      suggestion = 'Articulate why you chose this design pattern over alternatives and state any memory/throughput trade-offs.';
    }

    return new EvaluationFeedback({
      criterion: EvaluationCriterion.EXTENSIBILITY_AND_PATTERNS,
      score: Math.min(score, 95),
      evidence: evidence || 'Design reasoning provided.',
      concern,
      suggestion,
      confidence: 0.9
    });
  }
}

module.exports = DeterministicEvaluator;
