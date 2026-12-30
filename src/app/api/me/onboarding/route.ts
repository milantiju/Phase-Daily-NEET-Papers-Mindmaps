import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { userStreaks, users } from "@/db/schema";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";

const onboardingSchema = z.object({
  targetYear: z.number().int().min(2025).max(2035),
  preferredRotationStart: z.enum(["PHYSICS", "CHEMISTRY", "BIOLOGY"]),
  reminderTimeLocal: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/)
    .nullable()
    .optional(),
  timezone: z.string().min(1).max(64).default("Asia/Kolkata"),
  memeOptOut: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  try {
    const session = await requireAuth();
    const body = await req.json().catch(() => null);
    const parsed = onboardingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid onboarding fields", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const [updated] = await db
      .update(users)
      .set({
        targetYear: parsed.data.targetYear,
        preferredRotationStart: parsed.data.preferredRotationStart,
        reminderTimeLocal: parsed.data.reminderTimeLocal ?? null,
        timezone: parsed.data.timezone,
        ...(parsed.data.memeOptOut !== undefined
          ? { memeOptOut: parsed.data.memeOptOut }
          : {}),
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, session.userId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await db
      .update(userStreaks)
      .set({ timezone: parsed.data.timezone, updatedAt: new Date() })
      .where(eq(userStreaks.userId, session.userId));

    return NextResponse.json({ user: updated });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
