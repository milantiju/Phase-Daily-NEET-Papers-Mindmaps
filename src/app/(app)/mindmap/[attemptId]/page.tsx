import Link from "next/link";
import { and, eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { MindmapViewer } from "@/components/mindmap/MindmapViewer";
import { db } from "@/db/client";
import {
  mindmaps,
  papers,
  questions,
  testAttempts,
  weakTopicStats,
} from "@/db/schema";
import { getCurrentSession } from "@/server/auth/session";
import {
  annotateMindmapNodes,
  type RawMindmapEdge,
  type RawMindmapNode,
} from "@/server/domain/mindmap";

export default async function MindmapPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await getCurrentSession();
  if (!session) redirect("/today");

  const { attemptId } = await params;
  const [attempt] = await db
    .select()
    .from(testAttempts)
    .where(and(eq(testAttempts.id, attemptId), eq(testAttempts.userId, session.userId)))
    .limit(1);

  if (!attempt) notFound();
  if (attempt.status !== "REVIEWED") redirect(`/attempt/${attempt.id}`);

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

  const rawNodes: RawMindmapNode[] = [];
  const rawEdges: RawMindmapEdge[] = [];
  for (const m of maps) {
    rawNodes.push(...(m.nodesJson as RawMindmapNode[]));
    rawEdges.push(...(m.edgesJson as RawMindmapEdge[]));
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
            End-of-Day Revision
          </p>
          <h1 className="text-xl font-bold text-slate-900">Topic Mindmap</h1>
        </div>
        <Link
          href={`/review/${attempt.id}`}
          className="flex min-h-[44px] items-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-700"
        >
          Back to Review
        </Link>
      </header>

      <MindmapViewer
        nodes={annotateMindmapNodes(rawNodes, statMap)}
        edges={rawEdges}
      />
    </div>
  );
}
