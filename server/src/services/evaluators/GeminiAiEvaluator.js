const IEvaluator = require('../../domain/interfaces/IEvaluator');
const { Evaluation, EvaluatorType } = require('../../domain/Evaluation');
const { EvaluationFeedback, EvaluationCriterion } = require('../../domain/EvaluationFeedback');

/**
 * Gemini AI Evaluator
 * Leverages Google Gemini model to perform deep object-oriented reasoning and rubric analysis.
 * Uses structured JSON prompting to ensure consistent criteria, scores, evidence quotes, concerns, and suggestions.
 */
class GeminiAiEvaluator extends IEvaluator {
  constructor() {
    super();
    this.apiKey = process.env.GEMINI_API_KEY;
    this.modelName = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey !== 'your_gemini_api_key_here');
  }

  /**
   * Evaluates solution using Gemini REST API.
   * @param {import('../../domain/Submission').Submission} submission
   * @param {import('../../domain/Problem')} problem
   * @returns {Promise<Evaluation|null>}
   */
  async evaluate(submission, problem) {
    if (!this.isConfigured()) {
      return null;
    }

    const prompt = this.buildPrompt(submission, problem);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:generateContent?key=${this.apiKey}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000); // 12-second safe timeout

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json'
          }
        })
      });

      clearTimeout(timeout);

      if (!response.ok) {
        const errorText = await response.text();
        console.warn('Gemini API returned error status:', response.status, errorText);
        return null;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) return null;

      const parsed = JSON.parse(rawText);
      return this.transformToEvaluation(parsed, submission);
    } catch (err) {
      clearTimeout(timeout);
      console.warn('Gemini evaluation request failed or timed out:', err.message);
      return null;
    }
  }

  buildPrompt(submission, problem) {
    return `
You are an expert Low-Level Design (LLD) interviewer and software architect.
Evaluate the candidate's LLD practice solution for the problem below against standard object-oriented design dimensions.

### Problem: ${problem.title}
${problem.description}

### Problem Requirements:
${problem.requirements.map((r, i) => `${i + 1}. ${r}`).join('\n')}

### Candidate's Submitted Solution:
1. Requirements & Assumptions:
${submission.content.requirementsUnderstanding || 'N/A'}

2. Classes & Responsibilities:
${submission.content.classesAndResponsibilities || 'N/A'}

3. Relationships & Interfaces:
${submission.content.relationshipsAndInterfaces || 'N/A'}

4. Design Reasoning & Trade-offs:
${submission.content.designReasoning || 'N/A'}

### Instructions:
Evaluate objectively against these 4 criteria:
- REQUIREMENT_COVERAGE
- CLASS_RESPONSIBILITIES
- ENCAPSULATION_AND_INTERFACES
- EXTENSIBILITY_AND_PATTERNS

Ground all feedback strictly in evidence provided by the candidate. Do not hallucinate classes or designs not present.
Output must be a JSON object with this exact schema:
{
  "summary": "1-2 sentence overall design assessment",
  "feedbacks": [
    {
      "criterion": "REQUIREMENT_COVERAGE | CLASS_RESPONSIBILITIES | ENCAPSULATION_AND_INTERFACES | EXTENSIBILITY_AND_PATTERNS",
      "score": <number 0-100>,
      "evidence": "<exact quote or specific reference from candidate solution>",
      "concern": "<weakness, omission, or anti-pattern identified, or null if strong>",
      "suggestion": "<actionable, concrete advice for the next retry>",
      "confidence": 0.95
    }
  ]
}
`;
  }

  transformToEvaluation(parsedJson, submission) {
    const evaluation = new Evaluation({
      id: `eval-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      attemptId: submission.attemptId,
      submissionId: submission.id,
      evaluatorType: EvaluatorType.AI_GEMINI
    });

    if (Array.isArray(parsedJson.feedbacks)) {
      for (const item of parsedJson.feedbacks) {
        evaluation.addFeedback(
          new EvaluationFeedback({
            criterion: item.criterion,
            score: item.score,
            evidence: item.evidence || 'Analyzed candidate design text.',
            concern: item.concern || null,
            suggestion: item.suggestion || 'Review domain design conventions.',
            confidence: item.confidence || 0.9
          })
        );
      }
    }

    evaluation.markCompleted(parsedJson.summary || 'AI-assisted design evaluation completed.');
    return evaluation;
  }
}

module.exports = GeminiAiEvaluator;
