import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import {
  attemptAnswers,
  diagramAssets,
  examConfigs,
  papers,
  questions,
  testAttempts,
} from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

const createAttemptSchema = z.object({
  paperId: z.string().uuid(),
  acknowledgedFullLengthWarning: z.boolean().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = createAttemptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid paperId" }, { status: 400 });
    }

    const [paper] = await db
      .select()
      .from(papers)
      .where(eq(papers.id, parsed.data.paperId))
      .limit(1);

    if (!paper) {
      return NextResponse.json({ error: "Paper not found" }, { status: 404 });
    }

    if (
      paper.mode === "FULL_LENGTH" &&
      !parsed.data.acknowledgedFullLengthWarning
    ) {
      return NextResponse.json(
        { error: "Full-length warning acknowledgment required." },
        { status: 400 },
      );
    }

    let [attempt] = await db
      .select()
      .from(testAttempts)
      .where(
        and(
          eq(testAttempts.userId, session.userId),
          eq(testAttempts.paperId, paper.id),
          inArray(testAttempts.status, ["IN_PROGRESS", "PAUSED"]),
        ),
      )
      .limit(1);

    if (!attempt) {
      [attempt] = await db
        .insert(testAttempts)
        .values({
          userId: session.userId,
          paperId: paper.id,
          status: "IN_PROGRESS",
          startedAt: new Date(),
          lastResumedAt: new Date(),
        })
        .returning();
    }

    const [config] = await db
      .select()
      .from(examConfigs)
      .where(eq(examConfigs.id, paper.examConfigId))
      .limit(1);

    const rawQuestions =
      paper.questionIdsOrdered.length > 0
        ? await db
            .select({
              id: questions.id,
              syllabusNodeId: questions.syllabusNodeId,
              origin: questions.origin,
              pyqYear: questions.pyqYear,
              pyqShiftOrSource: questions.pyqShiftOrSource,
              stemMarkdown: questions.stemMarkdown,
              optionsJson: questions.optionsJson,
              diagramAssetId: questions.diagramAssetId,
              difficulty: questions.difficulty,
            })
            .from(questions)
            .where(inArray(questions.id, paper.questionIdsOrdered))
        : [];

    const questionMap = new Map(rawQuestions.map((q) => [q.id, q]));
    const orderedQuestions = paper.questionIdsOrdered
      .map((id) => questionMap.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));

    const diagramIds = orderedQuestions
      .map((q) => q.diagramAssetId)
      .filter((id): id is string => Boolean(id));

    const diagrams =
      diagramIds.length > 0
        ? await db
            .select()
            .from(diagramAssets)
            .where(inArray(diagramAssets.id, diagramIds))
        : [];

    const savedAnswers = await db
      .select()
      .from(attemptAnswers)
      .where(eq(attemptAnswers.attemptId, attempt.id));

    return NextResponse.json({
      attempt,
      paper: {
        id: paper.id,
        title: paper.title,
        mode: paper.mode,
        subjectScope: paper.subjectScope,
      },
      examConfig: config ?? null,
      questions: orderedQuestions,
      diagrams,
      savedAnswers,
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
