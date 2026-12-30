import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import {
  mindmaps,
  papers,
  questions,
  testAttempts,
  weakTopicStats,
} from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";
import {
  annotateMindmapNodes,
  type RawMindmapEdge,
  type RawMindmapNode,
} from "@/server/domain/mindmap";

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
        { error: "Mindmap unlocks after paper submission." },
        { status: 409 },
      );
    }

    const [paper] = await db
      .select()
      .from(papers)
      .where(eq(papers.id, attempt.paperId))
      .limit(1);

    const qs =
      paper && paper.questionIdsOrdered.length > 0
        ? await db
            .select({ syllabusNodeId: questions.syllabusNodeId })
            .from(questions)
            .where(inArray(questions.id, paper.questionIdsOrdered))
        : [];

    const nodeIds = Array.from(new Set(qs.map((q) => q.syllabusNodeId)));

    const maps =
      nodeIds.length > 0
        ? await db
            .select()
            .from(mindmaps)
            .where(inArray(mindmaps.syllabusNodeId, nodeIds))
        : [];

    const stats =
      nodeIds.length > 0
        ? await db
            .select()
            .from(weakTopicStats)
            .where(
              and(
                eq(weakTopicStats.userId, session.userId),
                inArray(weakTopicStats.syllabusNodeId, nodeIds),
              ),
            )
        : [];

    const statMap = new Map(
      stats.map((s) => [
        s.syllabusNodeId,
        {
          attemptsCount: s.attemptsCount,
          correctCount: s.correctCount,
          masteryScore: Number(s.masteryScore),
        },
      ]),
    );

    const combinedNodes: RawMindmapNode[] = [];
    const combinedEdges: RawMindmapEdge[] = [];
    for (const m of maps) {
      combinedNodes.push(...(m.nodesJson as RawMindmapNode[]));
      combinedEdges.push(...(m.edgesJson as RawMindmapEdge[]));
    }

    return NextResponse.json({
      attemptId: attempt.id,
      nodes: annotateMindmapNodes(combinedNodes, statMap),
      edges: combinedEdges,
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
