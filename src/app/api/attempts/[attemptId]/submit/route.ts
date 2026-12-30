import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";
import { InvalidTransitionError } from "@/server/domain/state-machine";
import { submitAttemptIdempotent } from "@/server/services/attempt-service";

const submitSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const session = await requireAuth();
    const { attemptId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const headerKey = req.headers.get("x-idempotency-key");
    const parsed = submitSchema.safeParse({
      idempotencyKey: body?.idempotencyKey ?? headerKey,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "idempotencyKey is required" },
        { status: 400 },
      );
    }

    const result = await submitAttemptIdempotent(
      attemptId,
      session.userId,
      parsed.data.idempotencyKey,
    );

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.httpStatus });
    }

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof InvalidTransitionError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
