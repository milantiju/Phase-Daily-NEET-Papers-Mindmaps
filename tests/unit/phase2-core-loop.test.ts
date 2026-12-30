import { describe, expect, it } from "vitest";
import {
  assertAttemptTransition,
  InvalidTransitionError,
} from "@/server/domain/state-machine";
import { computeNextStreak, toLocalDateString } from "@/server/domain/streaks";
import {
  classifyMasteryBand,
  computeMasteryScore,
  mergeTopicStats,
} from "@/server/domain/mastery";

describe("Phase 2 Core Loop", () => {
  it("enforces attempt state machine and full-length pause rules", () => {
    expect(() =>
      assertAttemptTransition("IN_PROGRESS", "PAUSED", "FULL_LENGTH"),
    ).not.toThrow();

    expect(() =>
      assertAttemptTransition("IN_PROGRESS", "PAUSED", "DAILY_SUBJECT"),
    ).toThrowError(InvalidTransitionError);

    expect(() =>
      assertAttemptTransition("REVIEWED", "IN_PROGRESS", "FULL_LENGTH"),
    ).toThrowError(InvalidTransitionError);
  });

  it("computes timezone-aware daily streaks idempotently", () => {
    // 2026-12-30T19:00:00Z is 2026-12-31 00:30 IST (+05:30)
    const utcEvening = new Date("2026-12-30T19:00:00Z");
    expect(toLocalDateString(utcEvening, "Asia/Kolkata")).toBe("2026-12-31");
    expect(toLocalDateString(utcEvening, "UTC")).toBe("2026-12-30");

    const day1 = computeNextStreak(
      { currentStreak: 0, longestStreak: 0, lastQualifyingDate: null },
      new Date("2026-12-29T10:00:00Z"),
      "Asia/Kolkata",
    );
    expect(day1).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastQualifyingDate: "2026-12-29",
    });

    // Same local day submit -> idempotent no-op
    const sameDay = computeNextStreak(
      day1,
      new Date("2026-12-29T16:00:00Z"),
      "Asia/Kolkata",
    );
    expect(sameDay).toEqual(day1);

    // Next local day -> increments
    const day2 = computeNextStreak(
      day1,
      new Date("2026-12-30T08:00:00Z"),
      "Asia/Kolkata",
    );
    expect(day2).toEqual({
      currentStreak: 2,
      longestStreak: 2,
      lastQualifyingDate: "2026-12-30",
    });

    // Missed a day -> resets currentStreak to 1, preserves longestStreak
    const afterGap = computeNextStreak(
      day2,
      new Date("2027-01-02T08:00:00Z"),
      "Asia/Kolkata",
    );
    expect(afterGap).toEqual({
      currentStreak: 1,
      longestStreak: 2,
      lastQualifyingDate: "2027-01-02",
    });
  });

  it("computes mastery score with speed, accuracy, and recency decay", () => {
    const freshStrong = computeMasteryScore({
      attemptsCount: 10,
      correctCount: 9,
      avgDwellMs: 45_000,
      daysSinceLastPractice: 0,
    });
    expect(freshStrong).toBeGreaterThanOrEqual(75);
    expect(classifyMasteryBand(10, freshStrong)).toBe("strong");

    const decayed = computeMasteryScore({
      attemptsCount: 10,
      correctCount: 9,
      avgDwellMs: 45_000,
      daysSinceLastPractice: 21,
    });
    expect(decayed).toBeLessThan(freshStrong);

    const merged = mergeTopicStats(
      { attemptsCount: 4, correctCount: 2, avgDwellMs: 60_000 },
      { attempts: 4, correct: 4, totalDwellMs: 160_000 },
    );
    expect(merged.attemptsCount).toBe(8);
    expect(merged.correctCount).toBe(6);
    expect(merged.avgDwellMs).toBe(50_000);
  });
});
