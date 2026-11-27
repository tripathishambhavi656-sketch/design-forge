const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Problem = require('../src/domain/Problem');
const { Attempt } = require('../src/domain/Attempt');
const { Submission } = require('../src/domain/Submission');
const { Evaluation, EvaluatorType, EvaluationStatus } = require('../src/domain/Evaluation');
const { EvaluationFeedback, EvaluationCriterion } = require('../src/domain/EvaluationFeedback');

describe('Evaluation & Domain Relationship Flow', () => {
  it('should link Problem -> Attempt -> Submission -> Evaluation -> Feedback', () => {
    // 1. Problem
    const problem = new Problem({
      id: 'prob-001',
      slug: 'parking-lot-system',
      title: 'Design a Multi-Floor Parking Lot',
      description: 'Support vehicles and spots.',
      requirements: ['Allocate spots', 'Generate ticket']
    });

    // 2. Attempt
    const attempt = new Attempt({
      id: 'att-001',
      problemId: problem.id,
      learnerId: 'learner-123'
    });
    assert.equal(attempt.problemId, problem.id);

    // 3. Submission
    attempt.markSubmitted();
    const submission = new Submission({
      id: 'sub-001',
      attemptId: attempt.id,
      content: {
        requirementsUnderstanding: 'Understands vehicle sizes and spot assignments in detail.',
        classesAndResponsibilities: 'ParkingLot, Level, Spot, Ticket, PaymentService with SRP.',
        relationshipsAndInterfaces: 'Level has-a Spot list; Ticket references Spot and Vehicle.',
        designReasoning: 'Used Factory for spot creation and Strategy for allocation algorithm.'
      }
    });
    assert.equal(submission.attemptId, attempt.id);

    // 4. Evaluation
    attempt.markEvaluating();
    const evaluation = new Evaluation({
      id: 'eval-001',
      attemptId: attempt.id,
      submissionId: submission.id,
      evaluatorType: EvaluatorType.HYBRID
    });

    // 5. Add Feedbacks
    evaluation.addFeedback(
      new EvaluationFeedback({
        criterion: EvaluationCriterion.CLASS_RESPONSIBILITIES,
        score: 85,
        evidence: 'ParkingLot delegates spot search to Level classes properly.',
        concern: 'PaymentService is directly coupled to Ticket generation.',
        suggestion: 'Introduce a BillingStrategy interface to decouple payment from ticketing.'
      })
    );

    evaluation.addFeedback(
      new EvaluationFeedback({
        criterion: EvaluationCriterion.EXTENSIBILITY_AND_PATTERNS,
        score: 95,
        evidence: 'Strategy pattern correctly abstracts spot allocation.',
        concern: null,
        suggestion: 'Consider caching available spot counts per floor for high-throughput gates.'
      })
    );

    // 6. Complete Evaluation
    evaluation.markCompleted('Strong domain design with clear encapsulation.');
    attempt.markCompleted();

    assert.equal(evaluation.status, EvaluationStatus.COMPLETED);
    assert.equal(evaluation.overallScore, 90); // (85 + 95) / 2
    assert.equal(evaluation.feedbacks.length, 2);
    assert.equal(attempt.status, 'COMPLETED');
  });

  it('should validate feedback constraints and reject feedback with invalid score', () => {
    assert.throws(
      () => {
        new EvaluationFeedback({
          criterion: EvaluationCriterion.REQUIREMENT_COVERAGE,
          score: 150, // Invalid > 100
          evidence: 'Some evidence',
          suggestion: 'Improve requirements'
        });
      },
      { message: /Score must be a number between 0 and 100/ }
    );
  });
});
