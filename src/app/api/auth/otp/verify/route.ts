import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { userStreaks, users } from "@/db/schema";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/server/auth/session";

const verifySchema = z
  .object({
    email: z.string().email().optional(),
    phone: z.string().min(8).max(20).optional(),
    code: z.string().min(4).max(12),
  })
  .refine((v) => Boolean(v.email || v.phone), {
    message: "Provide either email or phone.",
  });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid verification payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Local dev OTP check; replace with real OTP challenge verification in production
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Production OTP provider not configured." },
      { status: 501 },
    );
  }
  if (parsed.data.code !== "000000") {
    return NextResponse.json({ error: "Invalid OTP code." }, { status: 401 });
  }

  const lookupCol = parsed.data.email ? users.email : users.phone;
  const lookupVal = (parsed.data.email ?? parsed.data.phone)!;

  let [user] = await db.select().from(users).where(eq(lookupCol, lookupVal)).limit(1);
  let isNewUser = false;

  if (!user) {
    isNewUser = true;
    [user] = await db
      .insert(users)
      .values({
        email: parsed.data.email ?? null,
        phone: parsed.data.phone ?? null,
        role: "STUDENT",
      })
      .returning();

    await db
      .insert(userStreaks)
      .values({
        userId: user.id,
        timezone: user.timezone,
      })
      .onConflictDoNothing();
  }

  const token = signSessionToken({ userId: user.id, role: user.role });
  const res = NextResponse.json({ user, isNewUser });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });

  return res;
}
