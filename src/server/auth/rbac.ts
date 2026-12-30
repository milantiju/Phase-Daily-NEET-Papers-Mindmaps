import { NextResponse } from "next/server";
import { getCurrentSession, type SessionPayload, type UserRole } from "./session";

export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
  }
}

export async function requireAuth(): Promise<SessionPayload> {
  const session = await getCurrentSession();
  if (!session) {
    throw new AuthError(401, "Authentication required.");
  }
  return session;
}

export function assertRole(session: SessionPayload, allowed: readonly UserRole[]): void {
  if (!allowed.includes(session.role)) {
    throw new AuthError(403, "Insufficient permissions.");
  }
}

export async function requireRole(allowed: readonly UserRole[]): Promise<SessionPayload> {
  const session = await requireAuth();
  assertRole(session, allowed);
  return session;
}

export function toAuthErrorResponse(err: unknown): NextResponse | null {
  if (err instanceof AuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  return null;
}
