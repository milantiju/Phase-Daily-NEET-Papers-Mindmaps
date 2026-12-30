import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db/client";
import { testAttempts } from "@/db/schema";
import { getCurrentSession } from "@/server/auth/session";

export default async function ReviewPage({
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

  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Paper Submitted
        </p>
        <h1 className="text-xl font-bold text-slate-900">Attempt Review</h1>
      </header>

      <section className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div>
          <p className="text-xs text-slate-500">Score</p>
          <p className="text-2xl font-bold text-slate-900">{attempt.rawScore ?? "0.00"}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Accuracy</p>
          <p className="text-2xl font-bold text-slate-900">{attempt.accuracyPct ?? "0"}%</p>
        </div>
      </section>

      <Link
        href={`/mindmap/${attempt.id}`}
        className="flex min-h-[48px] items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white"
      >
        Open End-of-Day Mindmap
      </Link>
    </div>
  );
}
