export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastQualifyingDate: string | null; // YYYY-MM-DD in user's local timezone
}

/**
 * Formats a UTC Date into YYYY-MM-DD in the user's IANA timezone.
 * Falls back to Asia/Kolkata if an invalid timezone is provided.
 */
export function toLocalDateString(date: Date, timezone = "Asia/Kolkata"): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const year = parts.find((p) => p.type === "year")?.value ?? "1970";
    const month = parts.find((p) => p.type === "month")?.value ?? "01";
    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${year}-${month}-${day}`;
  } catch {
    return toLocalDateString(date, "Asia/Kolkata");
  }
}

function dayDiff(prevYmd: string, currYmd: string): number {
  const prevMs = Date.parse(`${prevYmd}T00:00:00Z`);
  const currMs = Date.parse(`${currYmd}T00:00:00Z`);
  return Math.round((currMs - prevMs) / 86_400_000);
}

/**
 * Pure, idempotent daily streak update:
 * - Same local date -> no double-award (returns unchanged state).
 * - Next local day (diff === 1) -> increments currentStreak.
 * - Gap > 1 day or first qualifying submission -> resets currentStreak to 1.
 */
export function computeNextStreak(
  prev: StreakState,
  submittedAt: Date,
  timezone = "Asia/Kolkata",
): StreakState {
  const todayLocal = toLocalDateString(submittedAt, timezone);

  if (!prev.lastQualifyingDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(prev.longestStreak, 1),
      lastQualifyingDate: todayLocal,
    };
  }

  const diff = dayDiff(prev.lastQualifyingDate, todayLocal);

  if (diff <= 0) {
    // Already qualified today (or out-of-order timestamp): idempotent no-op
    return prev;
  }

  const nextCurrent = diff === 1 ? prev.currentStreak + 1 : 1;
  return {
    currentStreak: nextCurrent,
    longestStreak: Math.max(prev.longestStreak, nextCurrent),
    lastQualifyingDate: todayLocal,
  };
}
