import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db/client";
import { importBatches, questions } from "@/db/schema";
import { questionImportItemSchema } from "@/lib/validation/question-import";
import { requireRole, toAuthErrorResponse } from "@/server/auth/rbac";

const bulkImportSchema = z.object({
  sourceLabel: z.string().trim().min(1).max(200),
  items: z.array(questionImportItemSchema).min(1).max(500),
});

export async function POST(req: Request) {
  try {
    const session = await requireRole(["ADMIN", "CONTENT_EDITOR"]);
    const body = await req.json().catch(() => null);
    const parsed = bulkImportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Import validation failed", issues: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const result = await db.transaction(async (tx) => {
      const [batch] = await tx
        .insert(importBatches)
        .values({
          importedBy: session.userId,
          sourceLabel: parsed.data.sourceLabel,
          itemCount: parsed.data.items.length,
        })
        .returning();

      const inserted = await tx
        .insert(questions)
        .values(
          parsed.data.items.map((item) => ({
            syllabusNodeId: item.syllabusNodeId,
            origin: item.origin,
            pyqYear: item.pyqYear ?? null,
            pyqShiftOrSource: item.pyqShiftOrSource ?? null,
            stemMarkdown: item.stemMarkdown,
            optionsJson: item.options,
            correctOptionId: item.correctOptionId,
            explanationMarkdown: item.explanationMarkdown,
            difficulty: item.difficulty,
            status: "DRAFT" as const,
            isSampleFixture: item.isSampleFixture,
            importBatchId: batch.id,
          })),
        )
        .returning({ id: questions.id });

      return { batch, insertedCount: inserted.length };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
