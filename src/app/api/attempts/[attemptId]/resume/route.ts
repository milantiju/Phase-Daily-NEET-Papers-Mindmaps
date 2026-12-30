import { NextResponse } from "next/server";
import { requireAuth, toAuthErrorResponse } from "@/server/auth/rbac";
import { InvalidTransitionError } from "@/server/domain/state-machine";
import { transitionAttemptPauseResume } from "@/server/services/attempt-service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> },
) {
  try {
    const session = await requireAuth();
    const { attemptId } = await context.params;
    const result = await transitionAttemptPauseResume(
      attemptId,
      session.userId,
      "IN_PROGRESS",
    );
    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ attempt: result.attempt });
  } catch (err) {
    if (err instanceof InvalidTransitionError) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
