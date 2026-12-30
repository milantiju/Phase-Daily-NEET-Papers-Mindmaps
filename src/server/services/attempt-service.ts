import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import {
  attemptAnswers,
  examConfigs,
  papers,
  questions,
  testAttempts,
  userStreaks,
  users,
  weakTopicStats,
} from "@/db/schema";
import { scoreAttemptAnswers } from "@/server/domain/exam-config";
import { mergeTopicStats } from "@/server/domain/mastery";
import { assertAttemptTransition, type AttemptStatus } from "@/server/domain/state-machine";
import { computeNextStreak } from "@/server/domain/streaks";

export async function transitionAttemptPauseResume(
  attemptId: string,
  userId: string,
  targetStatus: "PAUSED" | "IN_PROGRESS",
) {
  const [attempt] = await db
    .select()
    .from(testAttempts)
    .where(and(eq(testAttempts.id, attemptId), eq(testAttempts.userId, userId)))
    .limit(1);

  if (!attempt) return { error: "Attempt not found", status: 404 as const };

  const [paper] = await db
    .select()
    .from(papers)
    .where(eq(papers.id, attempt.paperId))
    .limit(1);

  if (!paper) return { error: "Paper not found", status: 404 as const };

  assertAttemptTransition(attempt.status as AttemptStatus, targetStatus, paper.mode);

  const [updated] = await db
    .update(testAttempts)
    .set({
      status: targetStatus,
      ...(targetStatus === "IN_PROGRESS" ? { lastResumedAt: new Date() } : {}),
    })
    .where(eq(testAttempts.id, attempt.id))
    .returning();

  return { attempt: updated, status: 200 as const };
}

export async function submitAttemptIdempotent(
  attemptId: string,
  userId: string,
  idempotencyKey: string,
) {
  return db.transaction(async (tx) => {
    const [attempt] = await tx
      .select()
      .from(testAttempts)
      .where(and(eq(testAttempts.id, attemptId), eq(testAttempts.userId, userId)))
      .limit(1);

    if (!attempt) {
      return { error: "Attempt not found", httpStatus: 404 as const };
    }

    // Idempotent replay check
    if (
      attempt.status === "REVIEWED" &&
      attempt.submitIdempotencyKey === idempotencyKey
    ) {
      const [streak] = await tx
        .select()
        .from(userStreaks)
        .where(eq(userStreaks.userId, userId))
        .limit(1);
      return {
        httpStatus: 200 as const,
        attempt,
        streak,
        mindmapUnlocked: true,
        idempotentReplay: true,
      };
    }

    const [paper] = await tx
      .select()
      .from(papers)
      .where(eq(papers.id, attempt.paperId))
      .limit(1);

    if (!paper) {
      return { error: "Paper not found", httpStatus: 404 as const };
    }

    assertAttemptTransition(attempt.status as AttemptStatus, "SUBMITTING", paper.mode);

    await tx
      .update(testAttempts)
      .set({ status: "SUBMITTING", submitIdempotencyKey: idempotencyKey })
      .where(eq(testAttempts.id, attempt.id));

    const [config] = await tx
      .select()
      .from(examConfigs)
      .where(eq(examConfigs.id, paper.examConfigId))
      .limit(1);

    if (!config) {
      return { error: "Exam config missing", httpStatus: 500 as const };
    }

    const paperQuestions = await tx
      .select()
      .from(questions)
      .where(inArray(questions.id, paper.questionIdsOrdered));

    const savedAnswers = await tx
      .select()
      .from(attemptAnswers)
      .where(eq(attemptAnswers.attemptId, attempt.id));

    const answerByQuestionId = new Map(savedAnswers.map((a) => [a.questionId, a]));

    const positiveMarks = Number(config.positiveMarks);
    const negativeMarks = Number(config.negativeMarks);
    const unattemptedMarks = Number(config.unattemptedMarks);

    const scoringInputs = paperQuestions.map((q) => ({
      selectedOptionId: answerByQuestionId.get(q.id)?.selectedOptionId ?? null,
      correctOptionId: q.correctOptionId,
    }));

    const scoreResult = scoreAttemptAnswers(scoringInputs, {
      positiveMarks,
      negativeMarks,
      unattemptedMarks,
    });

    // Persist per-question correctness & marks_awarded
    const topicDeltas = new Map<
      string,
      { attempts: number; correct: number; totalDwellMs: number }
    >();

    for (const q of paperQuestions) {
      const saved = answerByQuestionId.get(q.id);
      const selected = saved?.selectedOptionId ?? null;
      const isCorrect = selected === null ? null : selected === q.correctOptionId;
      const marks =
        selected === null
          ? unattemptedMarks
          : isCorrect
            ? positiveMarks
            : -negativeMarks;

      if (saved) {
        await tx
          .update(attemptAnswers)
          .set({ isCorrect, marksAwarded: marks.toFixed(2) })
          .where(eq(attemptAnswers.id, saved.id));
      } else {
        await tx.insert(attemptAnswers).values({
          attemptId: attempt.id,
          questionId: q.id,
          selectedOptionId: null,
          isMarkedReview: false,
          isVisited: false,
          dwellMs: 0,
          isCorrect: null,
          marksAwarded: unattemptedMarks.toFixed(2),
        });
      }

      if (selected !== null) {
        const prev = topicDeltas.get(q.syllabusNodeId) ?? {
          attempts: 0,
          correct: 0,
          totalDwellMs: 0,
        };
        prev.attempts += 1;
        prev.correct += isCorrect ? 1 : 0;
        prev.totalDwellMs += saved?.dwellMs ?? 0;
        topicDeltas.set(q.syllabusNodeId, prev);
      }
    }

    const submittedAt = new Date();
    const [reviewedAttempt] = await tx
      .update(testAttempts)
      .set({
        status: "REVIEWED",
        submittedAt,
        rawScore: scoreResult.rawScore.toFixed(2),
        accuracyPct: scoreResult.accuracyPct.toFixed(2),
      })
      .where(eq(testAttempts.id, attempt.id))
      .returning();

    // Update daily streak in user's local timezone
    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    const timezone = user?.timezone ?? "Asia/Kolkata";

    const [existingStreak] = await tx
      .select()
      .from(userStreaks)
      .where(eq(userStreaks.userId, userId))
      .limit(1);

    const nextStreak = computeNextStreak(
      {
        currentStreak: existingStreak?.currentStreak ?? 0,
        longestStreak: existingStreak?.longestStreak ?? 0,
        lastQualifyingDate: existingStreak?.lastQualifyingDate ?? null,
      },
      submittedAt,
      timezone,
    );

    const [updatedStreak] = await tx
      .insert(userStreaks)
      .values({
        userId,
        currentStreak: nextStreak.currentStreak,
        longestStreak: nextStreak.longestStreak,
        lastQualifyingDate: nextStreak.lastQualifyingDate,
        timezone,
        updatedAt: submittedAt,
      })
      .onConflictDoUpdate({
        target: userStreaks.userId,
        set: {
          currentStreak: nextStreak.currentStreak,
          longestStreak: nextStreak.longestStreak,
          lastQualifyingDate: nextStreak.lastQualifyingDate,
          timezone,
          updatedAt: submittedAt,
        },
      })
      .returning();

    // Update weak_topic_stats
    for (const [syllabusNodeId, delta] of topicDeltas.entries()) {
      const [existingStat] = await tx
        .select()
        .from(weakTopicStats)
        .where(
          and(
            eq(weakTopicStats.userId, userId),
            eq(weakTopicStats.syllabusNodeId, syllabusNodeId),
          ),
        )
        .limit(1);

      const merged = mergeTopicStats(
        {
          attemptsCount: existingStat?.attemptsCount ?? 0,
          correctCount: existingStat?.correctCount ?? 0,
          avgDwellMs: existingStat?.avgDwellMs ?? 0,
        },
        delta,
      );

      await tx
        .insert(weakTopicStats)
        .values({
          userId,
          syllabusNodeId,
          attemptsCount: merged.attemptsCount,
          correctCount: merged.correctCount,
          avgDwellMs: merged.avgDwellMs,
          masteryScore: merged.masteryScore.toFixed(2),
          updatedAt: submittedAt,
        })
        .onConflictDoUpdate({
          target: [weakTopicStats.userId, weakTopicStats.syllabusNodeId],
          set: {
            attemptsCount: merged.attemptsCount,
            correctCount: merged.correctCount,
            avgDwellMs: merged.avgDwellMs,
            masteryScore: merged.masteryScore.toFixed(2),
            updatedAt: submittedAt,
          },
        });
    }

    return {
      httpStatus: 200 as const,
      attempt: reviewedAttempt,
      streak: updatedStreak,
      weakTopicsUpdated: topicDeltas.size,
      mindmapUnlocked: true,
      idempotentReplay: false,
    };
  });
}
