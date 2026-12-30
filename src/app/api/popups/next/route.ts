import { and, eq, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { papers, popupMcqs, questions, testAttempts } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(req.url);
    const attemptId = url.searchParams.get("attemptId");

    let nodeIds: string[] = [];
    if (attemptId) {
      const [attempt] = await db
        .select()
        .from(testAttempts)
        .where(
          and(eq(testAttempts.id, attemptId), eq(testAttempts.userId, session.userId)),
        )
        .limit(1);

      if (attempt) {
        const [paper] = await db
          .select()
          .from(papers)
          .where(eq(papers.id, attempt.paperId))
          .limit(1);

        if (paper && paper.questionIdsOrdered.length > 0) {
          const qs = await db
            .select({ syllabusNodeId: questions.syllabusNodeId })
            .from(questions)
            .where(inArray(questions.id, paper.questionIdsOrdered));
          nodeIds = Array.from(new Set(qs.map((q) => q.syllabusNodeId)));
        }
      }
    }

    const whereClause =
      nodeIds.length > 0
        ? and(
            eq(popupMcqs.status, "PUBLISHED"),
            inArray(popupMcqs.syllabusNodeId, nodeIds),
          )
        : eq(popupMcqs.status, "PUBLISHED");

    const [popup] = await db
      .select()
      .from(popupMcqs)
      .where(whereClause)
      .orderBy(sql`random()`)
      .limit(1);

    return NextResponse.json({
      popup: popup ?? null,
      untimed: true,
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
