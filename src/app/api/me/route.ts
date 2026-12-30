import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { userStreaks, users } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

export async function GET() {
  try {
    const session = await requireAuth();
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, session.userId))
      .limit(1);

    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    const [streak] = await db
      .select()
      .from(userStreaks)
      .where(eq(userStreaks.userId, session.userId))
      .limit(1);

    return NextResponse.json({
      user,
      streak: streak ?? {
        currentStreak: 0,
        longestStreak: 0,
        lastQualifyingDate: null,
        timezone: user.timezone,
      },
    });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
