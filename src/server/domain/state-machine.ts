export type AttemptStatus =
  | "IDLE"
  | "LOADING"
  | "IN_PROGRESS"
  | "PAUSED"
  | "SUBMITTING"
  | "REVIEWED";

export type PaperMode = "DAILY_SUBJECT" | "FULL_LENGTH";

const ALLOWED_TRANSITIONS: Record<AttemptStatus, readonly AttemptStatus[]> = {
  IDLE: ["LOADING", "IN_PROGRESS"],
  LOADING: ["IN_PROGRESS"],
  IN_PROGRESS: ["PAUSED", "SUBMITTING"],
  PAUSED: ["IN_PROGRESS", "SUBMITTING"],
  SUBMITTING: ["REVIEWED"],
  REVIEWED: [],
};

export class InvalidTransitionError extends Error {
  constructor(from: AttemptStatus, to: AttemptStatus, reason?: string) {
    super(
      reason
        ? `Invalid attempt transition ${from} -> ${to}: ${reason}`
        : `Invalid attempt transition ${from} -> ${to}`,
    );
  }
}

export function assertAttemptTransition(
  from: AttemptStatus,
  to: AttemptStatus,
  mode: PaperMode,
): void {
  if (!ALLOWED_TRANSITIONS[from].includes(to)) {
    throw new InvalidTransitionError(from, to);
  }
  if (to === "PAUSED" && mode !== "FULL_LENGTH") {
    throw new InvalidTransitionError(
      from,
      to,
      "Pause is only supported in FULL_LENGTH mode.",
    );
  }
}
