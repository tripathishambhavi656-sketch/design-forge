const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { Submission, SubmissionFormat } = require('../src/domain/Submission');

describe('Submission Domain Entity', () => {
  const validTextContent = {
    requirementsUnderstanding: 'The parking lot must handle multiple vehicle sizes and dynamic spot allocation.',
    classesAndResponsibilities: 'ParkingLot (manager), Level (floor state), Spot (occupancy), Ticket (receipt).',
    relationshipsAndInterfaces: 'ParkingStrategy interface implemented by NearestFirstStrategy; ParkingLot has many Levels.',
    designReasoning: 'Applied Strategy pattern for spot allocation to adhere to Open-Closed Principle. Trade-off: in-memory map vs DB lookup.'
  };

  it('should create a valid text design submission when all required sections are complete', () => {
    const submission = new Submission({
      id: 'sub-001',
      attemptId: 'att-001',
      formatType: SubmissionFormat.TEXT_DESIGN,
      content: validTextContent
    });

    assert.equal(submission.id, 'sub-001');
    assert.equal(submission.formatType, SubmissionFormat.TEXT_DESIGN);
    assert.equal(submission.content.requirementsUnderstanding, validTextContent.requirementsUnderstanding);
    assert.ok(submission.submittedAt instanceof Date);
  });

  it('should reject a submission missing a required design section', () => {
    const incompleteContent = {
      requirementsUnderstanding: 'Good understanding of requirements.',
      // Missing classesAndResponsibilities!
      relationshipsAndInterfaces: 'Interfaces are defined properly.',
      designReasoning: 'Reasoning is provided here in depth.'
    };

    assert.throws(
      () => {
        new Submission({
          id: 'sub-002',
          attemptId: 'att-001',
          formatType: SubmissionFormat.TEXT_DESIGN,
          content: incompleteContent
        });
      },
      { message: /"Classes & Responsibilities" section is required/ }
    );
  });

  it('should reject a submission where a section is too brief to evaluate', () => {
    const briefContent = {
      ...validTextContent,
      designReasoning: 'Too short' // Less than 20 chars
    };

    assert.throws(
      () => {
        new Submission({
          id: 'sub-003',
          attemptId: 'att-001',
          formatType: SubmissionFormat.TEXT_DESIGN,
          content: briefContent
        });
      },
      { message: /is too brief to evaluate/ }
    );
  });

  it('should reject an unsupported format type', () => {
    assert.throws(
      () => {
        new Submission({
          id: 'sub-004',
          attemptId: 'att-001',
          formatType: 'AUDIO_RECORDING',
          content: validTextContent
        });
      },
      { message: /Unsupported submission format/ }
    );
  });
});
