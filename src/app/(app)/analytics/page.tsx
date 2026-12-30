import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { syllabusNodes, userStreaks, weakTopicStats } from "@/db/schema";
import { getCurrentSession } from "@/server/auth/session";
import { classifyMasteryBand } from "@/server/domain/mastery";

export default async function AnalyticsPage() {
  const session = await getCurrentSession();

  let streak = { currentStreak: 0, longestStreak: 0 };
  let weakTopics: Array<{
    chapter: string;
    subject: string;
    masteryScore: string;
    attemptsCount: number;
    correctCount: number;
  }> = [];

  if (session) {
    try {
      const [s] = await db
        .select()
        .from(userStreaks)
        .where(eq(userStreaks.userId, session.userId))
        .limit(1);
      if (s) streak = s;

      weakTopics = await db
        .select({
          chapter: syllabusNodes.chapter,
          subject: syllabusNodes.subject,
          masteryScore: weakTopicStats.masteryScore,
          attemptsCount: weakTopicStats.attemptsCount,
          correctCount: weakTopicStats.correctCount,
        })
        .from(weakTopicStats)
        .innerJoin(
          syllabusNodes,
          eq(weakTopicStats.syllabusNodeId, syllabusNodes.id),
        )
        .where(eq(weakTopicStats.userId, session.userId))
        .orderBy(weakTopicStats.masteryScore, desc(weakTopicStats.updatedAt))
        .limit(20);
    } catch {
      // DB unavailable during static build
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-xl font-bold text-slate-900 md:text-2xl">
          Streak &amp; Weak Topics
        </h1>
      </header>

      <section className="grid grid-cols-2 gap-3 md:max-w-lg">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs font-medium text-amber-800">Current Streak</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-950">
            {streak.currentStreak} days
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-600">Longest Streak</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">
            {streak.longestStreak} days
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-bold text-slate-900">Topic Mastery Tracker</h2>
        {weakTopics.length === 0 ? (
          <p className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            Complete a daily paper to track weak topics and mastery decay.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {weakTopics.map((t, i) => {
              const score = Number(t.masteryScore);
              const band = classifyMasteryBand(t.attemptsCount, score);
              return (
                <li
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">{t.subject}</p>
                    <p className="text-sm font-bold text-slate-900">{t.chapter}</p>
                    <p className="text-xs text-slate-600">
                      {t.correctCount}/{t.attemptsCount} correct
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-800">
                    {band} · {score}%
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
