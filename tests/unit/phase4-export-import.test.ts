import { describe, expect, it } from "vitest";
import {
  assertExactPageCount,
  validateCruxSinglePageBudget,
} from "@/server/pdf/crux-verifier";

describe("Phase 4 Export & Polish", () => {
  it("accepts a crux sheet within the 1-page budget", () => {
    const res = validateCruxSinglePageBudget({
      chapterTitle: "Electrostatics",
      subject: "PHYSICS",
      weekTag: "2026-W52",
      formulas: ["$F = \\frac{1}{4\\pi\\varepsilon_0} \\frac{q_1 q_2}{r^2}$"],
      highYieldPoints: ["Electric field inside a conductor in electrostatic equilibrium is zero."],
      commonTraps: ["Confusing potential ($V$) with electric field ($E$) inside a hollow sphere."],
    });
    expect(res.fitsOnePage).toBe(true);
    expect(res.reasons).toEqual([]);
  });

  it("rejects crux content that overflows the 1-page formula/text budget", () => {
    const res = validateCruxSinglePageBudget({
      chapterTitle: "Organic Chemistry",
      subject: "CHEMISTRY",
      weekTag: "2026-W52",
      formulas: Array.from({ length: 12 }, (_, i) => `Formula ${i + 1}`),
      highYieldPoints: ["Point 1"],
      commonTraps: ["Trap 1"],
    });
    expect(res.fitsOnePage).toBe(false);
    expect(res.reasons.length).toBeGreaterThan(0);
  });

  it("enforces exact 1-page PDF page count invariant", () => {
    expect(() => assertExactPageCount(1, 1)).not.toThrow();
    expect(() => assertExactPageCount(2, 1)).toThrow();
  });
});
