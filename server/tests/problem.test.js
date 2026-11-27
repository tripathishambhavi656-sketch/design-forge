const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const Problem = require('../src/domain/Problem');

describe('Problem Domain Entity', () => {
  it('should create a valid Problem instance with all required attributes', () => {
    const problem = new Problem({
      id: 'prob-101',
      slug: 'parking-lot-system',
      title: 'Design a Parking Lot System',
      description: 'A multi-floor parking lot with various spot types.',
      difficulty: 'MEDIUM',
      category: 'OBJECT_ORIENTED_DESIGN',
      requirements: ['Support Cars and Trucks', 'Allocate nearest spot'],
      constraints: ['Thread-safe allocation']
    });

    assert.equal(problem.id, 'prob-101');
    assert.equal(problem.slug, 'parking-lot-system');
    assert.equal(problem.difficulty, 'MEDIUM');
    assert.equal(problem.requirements.length, 2);
    assert.ok(problem.createdAt instanceof Date);
  });

  it('should throw an error when title is missing or empty', () => {
    assert.throws(
      () => {
        new Problem({
          id: 'prob-102',
          slug: 'empty-title',
          title: '   ',
          description: 'Valid description',
          requirements: ['Req 1']
        });
      },
      { message: /Problem title is required/ }
    );
  });

  it('should throw an error when requirements array is empty', () => {
    assert.throws(
      () => {
        new Problem({
          id: 'prob-103',
          slug: 'no-reqs',
          title: 'Title',
          description: 'Desc',
          requirements: []
        });
      },
      { message: /Problem must have at least one requirement/ }
    );
  });

  it('should throw an error when difficulty is invalid', () => {
    assert.throws(
      () => {
        new Problem({
          id: 'prob-104',
          slug: 'bad-diff',
          title: 'Title',
          description: 'Desc',
          difficulty: 'EXTREME',
          requirements: ['Req 1']
        });
      },
      { message: /Invalid difficulty/ }
    );
  });
});
