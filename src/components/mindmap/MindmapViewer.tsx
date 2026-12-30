"use client";

import { useState } from "react";
import type {
  AnnotatedMindmapNode,
  RawMindmapEdge,
} from "@/server/domain/mindmap";

interface MindmapViewerProps {
  nodes: AnnotatedMindmapNode[];
  edges: RawMindmapEdge[];
}

const BAND_COLORS: Record<AnnotatedMindmapNode["masteryBand"], string> = {
  strong: "#10b981",
  shaky: "#f59e0b",
  weak: "#ef4444",
  untested: "#94a3b8",
};

export function MindmapViewer({ nodes, edges }: MindmapViewerProps) {
  const [scale, setScale] = useState(1);
  const [selected, setSelected] = useState<AnnotatedMindmapNode | null>(
    nodes[0] ?? null,
  );

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-2 text-[11px] font-semibold">
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-900">Strong</span>
          <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-900">Shaky</span>
          <span className="rounded bg-rose-100 px-2 py-0.5 text-rose-900">Weak</span>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">Untested</span>
        </div>

        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, Number((s - 0.2).toFixed(1))))}
            aria-label="Zoom out mindmap"
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 bg-white text-sm font-bold"
          >
            -
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2, Number((s + 0.2).toFixed(1))))}
            aria-label="Zoom in mindmap"
            className="min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 bg-white text-sm font-bold"
          >
            +
          </button>
        </div>
      </div>

      <div className="h-80 w-full overflow-auto rounded-2xl border border-slate-200 bg-slate-50">
        {nodes.length === 0 ? (
          <p className="p-4 text-sm text-slate-600">
            No mindmap nodes published for today&apos;s chapters yet.
          </p>
        ) : (
          <svg
            width={640 * scale}
            height={420 * scale}
            viewBox="0 0 640 420"
            className="block touch-pan-x touch-pan-y"
          >
            {edges.map((edge) => {
              const from = nodeById.get(edge.source);
              const to = nodeById.get(edge.target);
              if (!from || !to) return null;
              return (
                <line
                  key={edge.id}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke="#cbd5e1"
                  strokeWidth={2}
                />
              );
            })}

            {nodes.map((node) => {
              const fill = BAND_COLORS[node.masteryBand];
              const isSel = selected?.id === node.id;
              return (
                <g
                  key={node.id}
                  onClick={() => setSelected(node)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isSel ? 28 : 24}
                    fill={fill}
                    stroke={isSel ? "#0f172a" : "#ffffff"}
                    strokeWidth={3}
                  />
                  <text
                    x={node.x}
                    y={node.y + 40}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="#0f172a"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      {selected && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">{selected.label}</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold uppercase text-slate-800">
              {selected.masteryBand} ({selected.masteryScore}%)
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Attempts: {selected.attemptsCount} · Correct: {selected.correctCount}
          </p>
          {selected.remediationHint && (
            <p className="mt-2 text-xs text-slate-700">{selected.remediationHint}</p>
          )}
        </section>
      )}
    </div>
  );
}
