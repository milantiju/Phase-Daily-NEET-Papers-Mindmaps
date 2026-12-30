import { z } from "zod";

export const SAMPLE_FIXTURE_LABEL = "SAMPLE_DO_NOT_USE_AS_PYQ";

export const questionOptionSchema = z.object({
  id: z.string().min(1).max(8),
  markdown: z.string().min(1),
});

export const questionImportItemSchema = z
  .object({
    syllabusNodeId: z.string().uuid(),
    origin: z.enum(["PYQ", "PRACTICE"]),
    pyqYear: z.number().int().min(1988).max(2100).nullable().optional(),
    pyqShiftOrSource: z.string().trim().min(1).nullable().optional(),
    stemMarkdown: z.string().trim().min(1),
    options: z.array(questionOptionSchema).min(2).max(6),
    correctOptionId: z.string().min(1),
    explanationMarkdown: z.string().trim().min(1),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).default("MEDIUM"),
    isSampleFixture: z.boolean().default(false),
  })
  .superRefine((item, ctx) => {
    if (item.origin === "PYQ") {
      if (!item.pyqYear) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pyqYear"],
          message: "Verified PYQ items must include pyqYear.",
        });
      }
      if (!item.pyqShiftOrSource) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["pyqShiftOrSource"],
          message: "Verified PYQ items must include pyqShiftOrSource.",
        });
      }
      if (item.isSampleFixture || item.stemMarkdown.includes(SAMPLE_FIXTURE_LABEL)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["origin"],
          message: "Sample fixtures cannot be imported with origin PYQ.",
        });
      }
    }

    const optionIds = new Set(item.options.map((o) => o.id));
    if (!optionIds.has(item.correctOptionId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["correctOptionId"],
        message: "correctOptionId must match one of the provided options.",
      });
    }
  });

export type QuestionImportItem = z.infer<typeof questionImportItemSchema>;
