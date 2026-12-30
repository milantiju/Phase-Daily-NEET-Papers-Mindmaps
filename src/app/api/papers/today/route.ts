import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { examConfigs, papers, testAttempts, users } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";
import { OFFICIAL_NTA_DISCLAIMER } from "@/server/domain/exam-config";
import { toLocalDateString } from "@/server/domain/streaks";

const ROTATION = ["PHYSICS", "CHEMISTRY", "BIOLOGY"] as const;

function pickSuggestedSubject(
  start: "PHYSICS" | "CHEMISTRY" | "BIOLOGY",
  localYmd: string,
) {
  const startIdx = ROTATION.indexOf(start);
  const dayNum = Math.floor(Date.parse(`${localYmd}T00:00:00Z`) / 86_400_000);
  return ROTATION[(startIdx + dayNum) % ROTATION.length];
}

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const url = new URL(req.url);
    const subjectOverride = url.searchParams.get("subjectOverride") as
      | "PHYSICS"
      | "CHEMISTRY"
      | "BIOLOGY"
      | null;

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    const localYmd = toLocalDateString(new Date(), user?.timezone ?? "Asia/Kolkata");
    const suggestedSubject = pickSuggestedSubject(
      user?.preferredRotationStart ?? "PHYSICS",
      localYmd,
    );
    const targetSubject = subjectOverride ?? suggestedSubject;

    const [activeConfig] = await db
      .select()
      .from(examConfigs)
      .where(eq(examConfigs.isActive, true))
      .limit(1);

    const [paper] = await db
      .select()
      .from(papers)
      .where(
        and(
          eq(papers.mode, "DAILY_SUBJECT"),
          eq(papers.status, "PUBLISHED"),
          sql`${targetSubject} = ANY(${papers.subjectScope})`,
        ),
      )
      .orderBy(desc(papers.scheduledDate), desc(papers.createdAt))
      .limit(1);

    let resumableAttempt = null;
    if (paper) {
      const [existing] = await db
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
      resumableAttempt = existing ?? null;
    }

    return NextResponse.json({
      localDate: localYmd,
      suggestedSubject,
      selectedSubject: targetSubject,
      paper: paper ?? null,
      resumableAttempt,
      examConfig: activeConfig ?? null,
      disclaimerText: activeConfig?.disclaimerText ?? OFFICIAL_NTA_DISCLAIMER,
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
