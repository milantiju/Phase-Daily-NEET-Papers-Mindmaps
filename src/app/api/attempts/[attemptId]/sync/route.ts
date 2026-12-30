import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { attemptAnswers, testAttempts } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

const syncSchema = z.object({
  elapsedSecondsDelta: z.number().int().min(0).max(3600).default(0),
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        selectedOptionId: z.string().nullable(),
        isMarkedReview: z.boolean(),
        isVisited: z.boolean(),
        dwellMsDelta: z.number().int().min(0).max(3_600_000).default(0),
        clientUpdatedAt: z.string(),
      }),
    )
    .max(200),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const session = await requireAuth();
    const { attemptId } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = syncSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid sync payload", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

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
    if (attempt.status !== "IN_PROGRESS" && attempt.status !== "PAUSED") {
      return NextResponse.json(
        { error: `Cannot sync attempt in status ${attempt.status}` },
        { status: 409 },
      );
    }

    await db.transaction(async (tx) => {
      if (parsed.data.elapsedSecondsDelta > 0 && attempt.status === "IN_PROGRESS") {
        await tx
          .update(testAttempts)
          .set({
            elapsedSeconds: sql`${testAttempts.elapsedSeconds} + ${parsed.data.elapsedSecondsDelta}`,
          })
          .where(eq(testAttempts.id, attempt.id));
      }

      for (const ans of parsed.data.answers) {
        const clientTs = new Date(ans.clientUpdatedAt);
        await tx
          .insert(attemptAnswers)
          .values({
            attemptId: attempt.id,
            questionId: ans.questionId,
            selectedOptionId: ans.selectedOptionId,
            isMarkedReview: ans.isMarkedReview,
            isVisited: ans.isVisited,
            dwellMs: ans.dwellMsDelta,
            clientUpdatedAt: Number.isNaN(clientTs.getTime()) ? new Date() : clientTs,
          })
          .onConflictDoUpdate({
            target: [attemptAnswers.attemptId, attemptAnswers.questionId],
            set: {
              selectedOptionId: ans.selectedOptionId,
              isMarkedReview: ans.isMarkedReview,
              isVisited: ans.isVisited,
              dwellMs: sql`${attemptAnswers.dwellMs} + ${ans.dwellMsDelta}`,
              clientUpdatedAt: Number.isNaN(clientTs.getTime())
                ? new Date()
                : clientTs,
            },
          });
      }
    });

    return NextResponse.json({
      serverSyncedAt: new Date().toISOString(),
      attemptStatus: attempt.status,
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
