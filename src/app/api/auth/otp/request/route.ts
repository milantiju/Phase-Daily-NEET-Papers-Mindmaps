import { NextResponse } from "next/server";
import { z } from "zod";

const requestSchema = z
  .object({
    email: z.string().email().optional(),
    phone: z.string().min(8).max(20).optional(),
  })
  .refine((v) => Boolean(v.email || v.phone), {
    message: "Provide either email or phone.",
  });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // In production, integrate SMS/Email OTP provider (e.g. Resend/Twilio/Firebase Auth)
  // and store a hashed short-lived OTP challenge in Redis/DB.
  return NextResponse.json(
    {
      sent: true,
      channel: parsed.data.email ? "email" : "phone",
      devHint:
        process.env.NODE_ENV !== "production"
          ? "Use code 000000 in local dev mode."
          : undefined,
    },
    { status: 202 },
  );
}
