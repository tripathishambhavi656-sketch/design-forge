const User = require('./User');
const Problem = require('./Problem');
const { Attempt, AttemptStatus } = require('./Attempt');
const { Submission, SubmissionFormat } = require('./Submission');
const { Evaluation, EvaluatorType, EvaluationStatus } = require('./Evaluation');
const { EvaluationFeedback, EvaluationCriterion } = require('./EvaluationFeedback');
const ISubmissionValidator = require('./interfaces/ISubmissionValidator');
const IEvaluator = require('./interfaces/IEvaluator');

module.exports = {
  User,
  Problem,
  Attempt,
  AttemptStatus,
  Submission,
  SubmissionFormat,
  Evaluation,
  EvaluatorType,
  EvaluationStatus,
  EvaluationFeedback,
  EvaluationCriterion,
  ISubmissionValidator,
  IEvaluator
};
