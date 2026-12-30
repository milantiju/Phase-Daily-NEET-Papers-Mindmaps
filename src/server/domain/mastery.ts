export interface TopicStatInput {
  attemptsCount: number;
  correctCount: number;
  avgDwellMs: number;
  daysSinceLastPractice?: number;
}

export type MasteryBand = "strong" | "shaky" | "weak" | "untested";

const TARGET_DWELL_MS = 60_000; // 60s baseline per NEET MCQ

/**
 * Computes a 0..100 mastery score combining:
 * - Accuracy (75% weight)
 * - Speed efficiency relative to 60s target (25% weight)
 * - Exponential recency decay (half-life ~21 days)
 */
export function computeMasteryScore(input: TopicStatInput): number {
  if (input.attemptsCount <= 0) return 0;

  const accuracyRatio = Math.min(1, Math.max(0, input.correctCount / input.attemptsCount));
  const dwell = Math.max(5_000, input.avgDwellMs || TARGET_DWELL_MS);
  const speedRatio = Math.min(1, TARGET_DWELL_MS / dwell);

  const baseScore = (accuracyRatio * 0.75 + speedRatio * 0.25) * 100;
  const days = Math.max(0, input.daysSinceLastPractice ?? 0);
  const decayFactor = Math.pow(0.5, days / 21);

  return Number((baseScore * decayFactor).toFixed(2));
}

export function classifyMasteryBand(
  attemptsCount: number,
  masteryScore: number,
): MasteryBand {
  if (attemptsCount <= 0) return "untested";
  if (masteryScore >= 75) return "strong";
  if (masteryScore >= 45) return "shaky";
  return "weak";
}

export function mergeTopicStats(
  existing: { attemptsCount: number; correctCount: number; avgDwellMs: number },
  delta: { attempts: number; correct: number; totalDwellMs: number },
) {
  const attemptsCount = existing.attemptsCount + delta.attempts;
  const correctCount = existing.correctCount + delta.correct;
  const totalPreviousDwell = existing.avgDwellMs * existing.attemptsCount;
  const avgDwellMs =
    attemptsCount === 0
      ? 0
      : Math.round((totalPreviousDwell + delta.totalDwellMs) / attemptsCount);

  return {
    attemptsCount,
    correctCount,
    avgDwellMs,
    masteryScore: computeMasteryScore({
      attemptsCount,
      correctCount,
      avgDwellMs,
      daysSinceLastPractice: 0,
    }),
  };
}
