import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { memes, users } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

export async function GET(req: Request) {
  try {
    const session = await requireAuth();
    const [user] = await db
      .select({ memeOptOut: users.memeOptOut })
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (user?.memeOptOut) {
      return NextResponse.json({ meme: null, optedOut: true });
    }

    const url = new URL(req.url);
    const subject = url.searchParams.get("subject") as
      | "PHYSICS"
      | "CHEMISTRY"
      | "BIOLOGY"
      | null;

    const whereClause = subject
      ? and(
          eq(memes.isSfw, true),
          eq(memes.isActive, true),
          eq(memes.subjectTag, subject),
        )
      : and(eq(memes.isSfw, true), eq(memes.isActive, true));

    const [meme] = await db
      .select()
      .from(memes)
      .where(whereClause)
      .orderBy(sql`random()`)
      .limit(1);

    return NextResponse.json({ meme: meme ?? null, optedOut: false });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
