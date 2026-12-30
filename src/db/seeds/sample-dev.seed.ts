import { db, pool } from "../client";
import { questions, syllabusNodes } from "../schema";
import { SAMPLE_FIXTURE_LABEL } from "../../lib/validation/question-import";

export function assertSampleSeedAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV === "production") {
    throw new Error("Refusing to run sample dev seed in production.");
  }
  if (env.ALLOW_SAMPLE_SEED !== "true") {
    throw new Error("Set ALLOW_SAMPLE_SEED=true to run sample dev seed fixtures.");
  }
}

export async function seedSampleDevFixtures() {
  assertSampleSeedAllowed();

  const [physicsNode] = await db
    .insert(syllabusNodes)
    .values({
      subject: "PHYSICS",
      chapter: "Kinematics",
      subtopic: "Projectile Motion",
      orderIndex: 1,
    })
    .returning();

  await db.insert(questions).values({
    syllabusNodeId: physicsNode.id,
    origin: "PRACTICE",
    pyqYear: null,
    pyqShiftOrSource: SAMPLE_FIXTURE_LABEL,
    stemMarkdown: `[${SAMPLE_FIXTURE_LABEL}] A particle is projected with speed $u$ at angle $45^\\circ$ to the horizontal. What is the ratio of maximum height to horizontal range?`,
    optionsJson: [
      { id: "A", markdown: "$1:2$" },
      { id: "B", markdown: "$1:4$" },
      { id: "C", markdown: "$1:1$" },
      { id: "D", markdown: "$2:1$" },
    ],
    correctOptionId: "B",
    explanationMarkdown: `For $\\theta = 45^\\circ$, $H = \\frac{u^2 \\sin^2 45^\\circ}{2g} = \\frac{u^2}{4g}$ and $R = \\frac{u^2 \\sin 90^\\circ}{g} = \\frac{u^2}{g}$, so $H:R = 1:4$.`,
    difficulty: "EASY",
    status: "DRAFT",
    isSampleFixture: true,
  });
}

if (require.main === module) {
  seedSampleDevFixtures()
    .then(() => {
      console.log(`Seeded ${SAMPLE_FIXTURE_LABEL} dev fixtures.`);
      return pool.end();
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
