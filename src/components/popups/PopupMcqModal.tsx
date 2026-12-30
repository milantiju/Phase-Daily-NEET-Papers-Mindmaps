"use client";

import { useState } from "react";
import { MathText } from "@/components/math/MathText";

export interface PopupMcqItem {
  id: string;
  prompt: string;
  optionsJson: Array<{ id: string; markdown: string }>;
  correctOptionId: string;
  explanation: string;
  sourceTag: string;
}

interface PopupMcqModalProps {
  item: PopupMcqItem;
  onClose: () => void;
}

export function PopupMcqModal({ item, onClose }: PopupMcqModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const answered = selectedId !== null;
  const isCorrect = selectedId === item.correctOptionId;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick active recall check"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
    >
      <div className="w-full max-w-md rounded-t-2xl bg-white p-4 shadow-xl sm:rounded-2xl">
        <div className="mb-2 flex items-center justify-between">
          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-900">
            Un-timed Recall Check · {item.sourceTag}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] text-xs font-semibold text-slate-600"
          >
            Skip
          </button>
        </div>

        <div className="text-sm font-medium text-slate-900">
          <MathText text={item.prompt} />
        </div>

        <div className="mt-3 flex flex-col gap-2">
          {item.optionsJson.map((opt) => {
            const isThis = selectedId === opt.id;
            const isRight = answered && opt.id === item.correctOptionId;
            const style = isRight
              ? "border-emerald-600 bg-emerald-50 text-emerald-950"
              : isThis && !isCorrect
                ? "border-rose-500 bg-rose-50 text-rose-950"
                : "border-slate-200 bg-white text-slate-800";

            return (
              <button
                key={opt.id}
                type="button"
                disabled={answered}
                onClick={() => setSelectedId(opt.id)}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm ${style}`}
              >
                <span className="font-bold">{opt.id}.</span>
                <MathText text={opt.markdown} className="flex-1" />
              </button>
            );
          })}
        </div>

        {answered && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-800">
            <p className="font-bold">
              {isCorrect ? "Spot on!" : `Correct answer: ${item.correctOptionId}`}
            </p>
            <p className="mt-1">
              <MathText text={item.explanation} />
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 min-h-[44px] w-full rounded-xl bg-slate-900 text-xs font-semibold text-white"
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
