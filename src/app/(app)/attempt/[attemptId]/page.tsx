import { and, eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { ExamRunner, type RunnerAnswerState } from "@/components/exam-runner/ExamRunner";
import { db } from "@/db/client";
import { attemptAnswers, papers, questions, testAttempts } from "@/db/schema";
import { getCurrentSession } from "@/server/auth/session";

export default async function AttemptPage({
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
  if (attempt.status === "REVIEWED") redirect(`/review/${attempt.id}`);

  const [paper] = await db
    .select()
    .from(papers)
    .where(eq(papers.id, attempt.paperId))
    .limit(1);

  if (!paper) notFound();

  const rawQuestions =
    paper.questionIdsOrdered.length > 0
      ? await db
          .select({
            id: questions.id,
            origin: questions.origin,
            pyqYear: questions.pyqYear,
            pyqShiftOrSource: questions.pyqShiftOrSource,
            stemMarkdown: questions.stemMarkdown,
            optionsJson: questions.optionsJson,
          })
          .from(questions)
          .where(inArray(questions.id, paper.questionIdsOrdered))
      : [];

  const qMap = new Map(rawQuestions.map((q) => [q.id, q]));
  const ordered = paper.questionIdsOrdered
    .map((id) => qMap.get(id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));

  const saved = await db
    .select()
    .from(attemptAnswers)
    .where(eq(attemptAnswers.attemptId, attempt.id));

  const initialAnswers: Record<string, RunnerAnswerState> = {};
  for (const a of saved) {
    initialAnswers[a.questionId] = {
      selectedOptionId: a.selectedOptionId,
      isMarkedReview: a.isMarkedReview,
      isVisited: a.isVisited,
    };
  }

  return (
    <ExamRunner
      attemptId={attempt.id}
      paperTitle={paper.title}
      mode={paper.mode}
      initialStatus={attempt.status === "PAUSED" ? "PAUSED" : "IN_PROGRESS"}
      initialElapsedSeconds={attempt.elapsedSeconds}
      questions={ordered}
      initialAnswers={initialAnswers}
    />
  );
}
