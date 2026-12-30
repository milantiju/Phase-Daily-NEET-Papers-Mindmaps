import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { papers } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

export async function GET() {
  try {
    await requireAuth();
    const list = await db
      .select()
      .from(papers)
      .where(and(eq(papers.mode, "FULL_LENGTH"), eq(papers.status, "PUBLISHED")))
      .orderBy(desc(papers.createdAt))
      .limit(20);

    return NextResponse.json({
      papers: list,
      warning: {
        title: "Full-Length Paper Mode",
        message:
          "Full-length papers are long and mentally demanding. Auto-save, subject-jump, and pause/resume are enabled so you can take breaks safely.",
      },
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
