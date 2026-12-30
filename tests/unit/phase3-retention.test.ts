import { describe, expect, it } from "vitest";
import { annotateMindmapNodes } from "@/server/domain/mindmap";

describe("Phase 3 Retention Layer", () => {
  it("annotates mindmap nodes with strong, shaky, weak, and untested mastery bands", () => {
    const nodes = [
      { id: "n1", label: "Kinematics", syllabusNodeId: "s1", x: 100, y: 100 },
      { id: "n2", label: "Laws of Motion", syllabusNodeId: "s2", x: 250, y: 100 },
      { id: "n3", label: "Rotational Motion", syllabusNodeId: "s3", x: 400, y: 100 },
      { id: "n4", label: "Gravitation", syllabusNodeId: "s4", x: 550, y: 100 },
    ];

    const stats = new Map([
      ["s1", { attemptsCount: 10, correctCount: 9, masteryScore: 88 }],
      ["s2", { attemptsCount: 6, correctCount: 3, masteryScore: 55 }],
      ["s3", { attemptsCount: 8, correctCount: 1, masteryScore: 22 }],
    ]);

    const annotated = annotateMindmapNodes(nodes, stats);
    expect(annotated.map((n) => n.masteryBand)).toEqual([
      "strong",
      "shaky",
      "weak",
      "untested",
    ]);
  });
});
