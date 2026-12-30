import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import {
  attemptAnswers,
  memes,
  papers,
  questions,
  testAttempts,
  users,
} from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const session = await requireAuth();
    const { attemptId } = await context.params;

    const [attempt] = await db
      .select()
      .from(testAttempts)
      .where(
        and(eq(testAttempts.id, attemptId), eq(testAttempts.userId, session.userId)),
      )
      .limit(1);

    if (!attempt) {
      return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
    }
    if (attempt.status !== "REVIEWED") {
      return NextResponse.json(
        { error: "Review is only available after submission." },
        { status: 409 },
      );
    }

    const [paper] = await db
      .select()
      .from(papers)
      .where(eq(papers.id, attempt.paperId))
      .limit(1);

    const paperQuestions =
      paper && paper.questionIdsOrdered.length > 0
        ? await db
            .select()
            .from(questions)
            .where(inArray(questions.id, paper.questionIdsOrdered))
        : [];

    const answers = await db
      .select()
      .from(attemptAnswers)
      .where(eq(attemptAnswers.attemptId, attempt.id));

    const answerMap = new Map(answers.map((a) => [a.questionId, a]));
    const questionMap = new Map(paperQuestions.map((q) => [q.id, q]));

    const items = (paper?.questionIdsOrdered ?? [])
      .map((qId) => {
        const q = questionMap.get(qId);
        if (!q) return null;
        const a = answerMap.get(qId);
        return {
          questionId: q.id,
          origin: q.origin,
          pyqYear: q.pyqYear,
          pyqShiftOrSource: q.pyqShiftOrSource,
          stemMarkdown: q.stemMarkdown,
          optionsJson: q.optionsJson,
          correctOptionId: q.correctOptionId,
          explanationMarkdown: q.explanationMarkdown,
          selectedOptionId: a?.selectedOptionId ?? null,
          isCorrect: a?.isCorrect ?? null,
          marksAwarded: a?.marksAwarded ?? "0.00",
          dwellMs: a?.dwellMs ?? 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    let breakMeme = null;
    if (!user?.memeOptOut) {
      const [meme] = await db
        .select()
        .from(memes)
        .where(and(eq(memes.isSfw, true), eq(memes.isActive, true)))
        .limit(1);
      breakMeme = meme ?? null;
    }

    return NextResponse.json({
      attempt,
      items,
      breakMeme,
      mindmapUnlocked: true,
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
