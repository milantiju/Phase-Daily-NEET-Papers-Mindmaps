import { db, pool } from "../client";
import { examConfigs } from "../schema";
import { OFFICIAL_NTA_DISCLAIMER } from "../../server/domain/exam-config";

export async function seedExamConfigs() {
  await db
    .insert(examConfigs)
    .values({
      name: "NEET_UG_STANDARD_PRACTICE",
      version: 1,
      positiveMarks: "4.00",
      negativeMarks: "1.00",
      unattemptedMarks: "0.00",
      durationMinutes: 60, // Daily subject-wise default; full-length overrides via paper/config
      rulesMetadata: {
        dailySubjectQuestionTarget: 45,
        fullLengthDurationMinutes: 200,
        note: "Configurable ruleset; verify against latest official NTA brochure.",
      },
      disclaimerText: OFFICIAL_NTA_DISCLAIMER,
      isActive: true,
    })
    .onConflictDoNothing();
}

if (require.main === module) {
  seedExamConfigs()
    .then(() => {
      console.log("Seeded exam_configs.");
      return pool.end();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
