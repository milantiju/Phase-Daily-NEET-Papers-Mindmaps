import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { userStreaks, users } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

const settingsSchema = z.object({
  memeOptOut: z.boolean().optional(),
  timezone: z.string().min(1).max(64).optional(),
  preferredRotationStart: z.enum(["PHYSICS", "CHEMISTRY", "BIOLOGY"]).optional(),
});

export async function PATCH(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.data.memeOptOut !== undefined
          ? { memeOptOut: parsed.data.memeOptOut }
          : {}),
        ...(parsed.data.timezone !== undefined
          ? { timezone: parsed.data.timezone }
          : {}),
        ...(parsed.data.preferredRotationStart !== undefined
          ? { preferredRotationStart: parsed.data.preferredRotationStart }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, session.userId))
      .returning();

    if (parsed.data.timezone) {
      await db
        .update(userStreaks)
        .set({ timezone: parsed.data.timezone, updatedAt: new Date() })
        .where(eq(userStreaks.userId, session.userId));
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
