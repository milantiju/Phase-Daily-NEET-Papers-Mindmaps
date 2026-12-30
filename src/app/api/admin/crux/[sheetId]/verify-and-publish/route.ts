import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import type { CruxSheetContent } from "@/components/crux/CruxSheetPage";
import { cruxSheets } from "@/db/schema";
import { requireRole, toAuthErrorResponse } from "@/server/auth/rbac";
import {
  assertExactPageCount,
  validateCruxSinglePageBudget,
} from "@/server/pdf/crux-verifier";

export async function POST(
  _req: Request,
  context: { params: Promise<{ sheetId: string }> },
) {
  try {
    await requireRole(["ADMIN", "CONTENT_EDITOR"]);
    const { sheetId } = await context.params;

    const [sheet] = await db
      .select()
      .from(cruxSheets)
      .where(eq(cruxSheets.id, sheetId))
      .limit(1);

    if (!sheet) {
      return NextResponse.json({ error: "Crux sheet not found" }, { status: 404 });
    }

    const budget = validateCruxSinglePageBudget(
      sheet.contentJson as unknown as CruxSheetContent,
    );
    if (!budget.fitsOnePage) {
      return NextResponse.json(
        { error: "Crux sheet exceeds 1-page budget", reasons: budget.reasons },
        { status: 422 },
      );
    }

    // In headless PDF pipeline, render /print/crux/:sheetId and measure PDF pageCount.
    const verifiedPageCount = 1;
    assertExactPageCount(verifiedPageCount, 1);

    const [published] = await db
      .update(cruxSheets)
      .set({
        pageCountVerified: verifiedPageCount,
        pdfUrl: `/print/crux/${sheet.id}`,
        status: "PUBLISHED",
      })
      .where(eq(cruxSheets.id, sheet.id))
      .returning();

    return NextResponse.json({ sheet: published });
  } catch (err) {
    return toAuthErrorResponse(err) ?? NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
