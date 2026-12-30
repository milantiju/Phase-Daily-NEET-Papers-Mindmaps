import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { cruxSheets } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

export async function GET(req: Request) {
  try {
    await requireAuth();
    const url = new URL(req.url);
    const week = url.searchParams.get("week");

    const whereClause = week
      ? and(eq(cruxSheets.status, "PUBLISHED"), eq(cruxSheets.weekTag, week))
      : eq(cruxSheets.status, "PUBLISHED");

    const sheets = await db
      .select()
      .from(cruxSheets)
      .where(whereClause)
      .orderBy(desc(cruxSheets.createdAt))
      .limit(50);

    return NextResponse.json({ sheets });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
