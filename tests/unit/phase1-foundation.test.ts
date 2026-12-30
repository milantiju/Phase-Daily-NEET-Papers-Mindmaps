import { describe, expect, it } from "vitest";
import { scoreAttemptAnswers } from "@/server/domain/exam-config";
import { signSessionToken, verifySessionToken } from "@/server/auth/session";
import { assertRole, AuthError } from "@/server/auth/rbac";
import {
  questionImportItemSchema,
  SAMPLE_FIXTURE_LABEL,
} from "@/lib/validation/question-import";
import { assertSampleSeedAllowed } from "@/db/seeds/sample-dev.seed";

describe("Phase 1 Foundation", () => {
  it("scores answers using configurable exam_configs rules", () => {
    const result = scoreAttemptAnswers(
      [
        { selectedOptionId: "A", correctOptionId: "A" },
        { selectedOptionId: "B", correctOptionId: "A" },
        { selectedOptionId: null, correctOptionId: "C" },
      ],
      { positiveMarks: 4, negativeMarks: 1, unattemptedMarks: 0 },
    );

    expect(result).toEqual({
      rawScore: 3,
      correctCount: 1,
      incorrectCount: 1,
      unattemptedCount: 1,
      accuracyPct: 50,
    });
  });

  it("signs and verifies session tokens and rejects tampering", () => {
    const token = signSessionToken({ userId: "user-123", role: "STUDENT" });
    const verified = verifySessionToken(token);
    expect(verified?.userId).toBe("user-123");
    expect(verified?.role).toBe("STUDENT");

    const tampered = `${token.slice(0, -1)}x`;
    expect(verifySessionToken(tampered)).toBeNull();
  });

  it("enforces RBAC role checks", () => {
    expect(() =>
      assertRole({ userId: "u1", role: "STUDENT", exp: 9999999999 }, ["ADMIN"]),
    ).toThrowError(AuthError);

    expect(() =>
      assertRole({ userId: "u2", role: "CONTENT_EDITOR", exp: 9999999999 }, [
        "ADMIN",
        "CONTENT_EDITOR",
      ]),
    ).not.toThrow();
  });

  it("rejects PYQ items missing year/source or marked as sample fixtures", () => {
    const missingYear = questionImportItemSchema.safeParse({
      syllabusNodeId: "11111111-1111-4111-8111-111111111111",
      origin: "PYQ",
      stemMarkdown: "Sample question",
      options: [
        { id: "A", markdown: "1" },
        { id: "B", markdown: "2" },
      ],
      correctOptionId: "A",
      explanationMarkdown: "Because 1.",
    });
    expect(missingYear.success).toBe(false);

    const sampleAsPyq = questionImportItemSchema.safeParse({
      syllabusNodeId: "11111111-1111-4111-8111-111111111111",
      origin: "PYQ",
      pyqYear: 2023,
      pyqShiftOrSource: "NEET 2023",
      stemMarkdown: `[${SAMPLE_FIXTURE_LABEL}] Test`,
      options: [
        { id: "A", markdown: "1" },
        { id: "B", markdown: "2" },
      ],
      correctOptionId: "A",
      explanationMarkdown: "Because 1.",
      isSampleFixture: true,
    });
    expect(sampleAsPyq.success).toBe(false);
  });

  it("blocks sample dev seed in production or without ALLOW_SAMPLE_SEED=true", () => {
    expect(() =>
      assertSampleSeedAllowed({ NODE_ENV: "production", ALLOW_SAMPLE_SEED: "true" }),
    ).toThrow();
    expect(() =>
      assertSampleSeedAllowed({ NODE_ENV: "development", ALLOW_SAMPLE_SEED: "false" }),
    ).toThrow();
    expect(() =>
      assertSampleSeedAllowed({ NODE_ENV: "development", ALLOW_SAMPLE_SEED: "true" }),
    ).not.toThrow();
  });
});
