export const OFFICIAL_NTA_DISCLAIMER =
  "Scoring and section rules are configurable and provided for practice convenience. Always verify exact exam-day marking, section structure, and optional-question rules against the latest official NTA NEET (UG) Information Bulletin.";

export interface ExamScoringConfig {
  id: string;
  name: string;
  version: number;
  positiveMarks: number;
  negativeMarks: number; // magnitude deducted for wrong answer (e.g. 1 means -1)
  unattemptedMarks: number;
  durationMinutes: number;
  disclaimerText: string;
}

export interface AnswerForScoring {
  selectedOptionId: string | null;
  correctOptionId: string;
}

export interface ScoringResult {
  rawScore: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  accuracyPct: number;
}

export function scoreAttemptAnswers(
  answers: readonly AnswerForScoring[],
  config: Pick<ExamScoringConfig, "positiveMarks" | "negativeMarks" | "unattemptedMarks">,
): ScoringResult {
  let rawScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  for (const ans of answers) {
    if (!ans.selectedOptionId) {
      unattemptedCount += 1;
      rawScore += config.unattemptedMarks;
    } else if (ans.selectedOptionId === ans.correctOptionId) {
      correctCount += 1;
      rawScore += config.positiveMarks;
    } else {
      incorrectCount += 1;
      rawScore -= config.negativeMarks;
    }
  }

  const attempted = correctCount + incorrectCount;
  const accuracyPct = attempted === 0 ? 0 : Number(((correctCount / attempted) * 100).toFixed(2));

  return {
    rawScore: Number(rawScore.toFixed(2)),
    correctCount,
    incorrectCount,
    unattemptedCount,
    accuracyPct,
  };
}
