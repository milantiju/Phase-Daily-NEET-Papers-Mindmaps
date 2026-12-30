import { classifyMasteryBand, type MasteryBand } from "./mastery";

export interface RawMindmapNode {
  id: string;
  label: string;
  syllabusNodeId?: string;
  x: number;
  y: number;
  remediationHint?: string;
}

export interface RawMindmapEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface AnnotatedMindmapNode extends RawMindmapNode {
  masteryBand: MasteryBand;
  masteryScore: number;
  attemptsCount: number;
  correctCount: number;
}

export function annotateMindmapNodes(
  nodes: readonly RawMindmapNode[],
  statsByNodeId: ReadonlyMap<
    string,
    { attemptsCount: number; correctCount: number; masteryScore: number }
  >,
): AnnotatedMindmapNode[] {
  return nodes.map((node) => {
    const stat = node.syllabusNodeId
      ? statsByNodeId.get(node.syllabusNodeId)
      : undefined;

    if (!stat) {
      return {
        ...node,
        masteryBand: "untested",
        masteryScore: 0,
        attemptsCount: 0,
        correctCount: 0,
      };
    }

    return {
      ...node,
      masteryBand: classifyMasteryBand(stat.attemptsCount, stat.masteryScore),
      masteryScore: stat.masteryScore,
      attemptsCount: stat.attemptsCount,
      correctCount: stat.correctCount,
    };
  });
}
