import type { CruxSheetContent } from "@/components/crux/CruxSheetPage";

const MAX_FORMULAS = 10;
const MAX_HIGH_YIELD = 12;
const MAX_TRAPS = 6;
const MAX_TOTAL_CHARS = 2600;

export interface CruxOverflowCheck {
  fitsOnePage: boolean;
  reasons: string[];
}

/**
 * Deterministic pre-render overflow guard for 1-page-per-chapter crux sheets.
 * Paired with headless Chromium PDF page-count verification (pageCount === 1).
 */
export function validateCruxSinglePageBudget(
  content: CruxSheetContent,
): CruxOverflowCheck {
  const reasons: string[] = [];

  if (content.formulas.length > MAX_FORMULAS) {
    reasons.push(`Too many formulas (${content.formulas.length} > ${MAX_FORMULAS}).`);
  }
  if (content.highYieldPoints.length > MAX_HIGH_YIELD) {
    reasons.push(
      `Too many high-yield points (${content.highYieldPoints.length} > ${MAX_HIGH_YIELD}).`,
    );
  }
  if (content.commonTraps.length > MAX_TRAPS) {
    reasons.push(`Too many traps (${content.commonTraps.length} > ${MAX_TRAPS}).`);
  }

  const totalChars = [
    content.chapterTitle,
    ...content.formulas,
    ...content.highYieldPoints,
    ...content.commonTraps,
  ].reduce((sum, s) => sum + s.length, 0);

  if (totalChars > MAX_TOTAL_CHARS) {
    reasons.push(`Total text length ${totalChars} exceeds 1-page budget (${MAX_TOTAL_CHARS}).`);
  }

  return {
    fitsOnePage: reasons.length === 0,
    reasons,
  };
}

export function assertExactPageCount(
  pageCount: number,
  expectedPages = 1,
): void {
  if (pageCount !== expectedPages) {
    throw new Error(
      `Crux PDF page count invariant failed: expected ${expectedPages}, got ${pageCount}.`,
    );
  }
}
