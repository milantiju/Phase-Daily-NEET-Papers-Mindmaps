"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MathText } from "@/components/math/MathText";
import { PlantCellSketch } from "@/components/math/PlantCellSketch";
import {
  clearQueuedAnswers,
  loadQueuedAnswers,
  saveQueuedAnswer,
} from "@/lib/offline-queue";

export interface RunnerQuestion {
  id: string;
  origin: "PYQ" | "PRACTICE";
  pyqYear: number | null;
  pyqShiftOrSource: string | null;
  stemMarkdown: string;
  optionsJson: Array<{ id: string; markdown: string }>;
  showPlantCellSketch?: boolean;
  conceptNote?: string;
}

export interface RunnerAnswerState {
  selectedOptionId: string | null;
  isMarkedReview: boolean;
  isVisited: boolean;
}

interface ExamRunnerProps {
  attemptId: string;
  paperTitle: string;
  mode: "DAILY_SUBJECT" | "FULL_LENGTH";
  initialStatus: "IN_PROGRESS" | "PAUSED";
  initialElapsedSeconds: number;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, RunnerAnswerState>;
  onDemoSubmit?: (
    answers: Record<string, RunnerAnswerState>,
    elapsedSeconds: number,
  ) => void;
}

export function ExamRunner({
  attemptId,
  paperTitle,
  mode,
  initialStatus,
  initialElapsedSeconds,
  questions,
  initialAnswers,
  onDemoSubmit,
}: ExamRunnerProps) {
  const router = useRouter();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, RunnerAnswerState>>(initialAnswers);
  const [status, setStatus] = useState<"IN_PROGRESS" | "PAUSED">(initialStatus);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialElapsedSeconds);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [conceptOpen, setConceptOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pendingSecondsRef = useRef(0);
  const questionEnteredAtRef = useRef<number>(Date.now());
  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${attemptId}-${Date.now()}`,
  );

  const currentQuestion = questions[currentIdx];

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    setIsOffline(typeof navigator !== "undefined" ? !navigator.onLine : false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (status !== "IN_PROGRESS") return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      pendingSecondsRef.current += 1;
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  const flushSync = useCallback(async () => {
    if (onDemoSubmit) return;
    const queued = loadQueuedAnswers(attemptId);
    const items = Object.values(queued);
    const secondsDelta = pendingSecondsRef.current;

    if (items.length === 0 && secondsDelta === 0) return;

    setSyncing(true);
    try {
      const res = await fetch(`/api/attempts/${attemptId}/sync`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elapsedSecondsDelta: secondsDelta,
          answers: items,
        }),
      });
      if (res.ok) {
        pendingSecondsRef.current = 0;
        clearQueuedAnswers(
          attemptId,
          items.map((i) => i.questionId),
        );
      }
    } catch {
      // Keep queued locally for retry when network recovers
    } finally {
      setSyncing(false);
    }
  }, [attemptId, onDemoSubmit]);

  useEffect(() => {
    const id = window.setInterval(() => {
      void flushSync();
    }, 8000);
    return () => window.clearInterval(id);
  }, [flushSync]);

  const recordDwellForCurrent = useCallback(() => {
    if (!currentQuestion || onDemoSubmit) return;
    const now = Date.now();
    const dwellMsDelta = Math.max(0, now - questionEnteredAtRef.current);
    questionEnteredAtRef.current = now;

    const existing = answers[currentQuestion.id] ?? {
      selectedOptionId: null,
      isMarkedReview: false,
      isVisited: true,
    };

    saveQueuedAnswer(attemptId, {
      questionId: currentQuestion.id,
      selectedOptionId: existing.selectedOptionId,
      isMarkedReview: existing.isMarkedReview,
      isVisited: true,
      dwellMsDelta,
      clientUpdatedAt: new Date().toISOString(),
    });
  }, [answers, attemptId, currentQuestion, onDemoSubmit]);

  const selectOption = (optionId: string) => {
    if (!currentQuestion || status !== "IN_PROGRESS") return;
    const prev = answers[currentQuestion.id] ?? {
      selectedOptionId: null,
      isMarkedReview: false,
      isVisited: true,
    };
    const nextSelected = prev.selectedOptionId === optionId ? null : optionId;
    const nextState: RunnerAnswerState = {
      ...prev,
      selectedOptionId: nextSelected,
      isVisited: true,
    };
    setAnswers((all) => ({ ...all, [currentQuestion.id]: nextState }));
    if (!onDemoSubmit) {
      saveQueuedAnswer(attemptId, {
        questionId: currentQuestion.id,
        selectedOptionId: nextState.selectedOptionId,
        isMarkedReview: nextState.isMarkedReview,
        isVisited: true,
        dwellMsDelta: 0,
        clientUpdatedAt: new Date().toISOString(),
      });
    }
  };

  const toggleReview = () => {
    if (!currentQuestion || status !== "IN_PROGRESS") return;
    const prev = answers[currentQuestion.id] ?? {
      selectedOptionId: null,
      isMarkedReview: false,
      isVisited: true,
    };
    const nextState: RunnerAnswerState = {
      ...prev,
      isMarkedReview: !prev.isMarkedReview,
      isVisited: true,
    };
    setAnswers((all) => ({ ...all, [currentQuestion.id]: nextState }));
    if (!onDemoSubmit) {
      saveQueuedAnswer(attemptId, {
        questionId: currentQuestion.id,
        selectedOptionId: nextState.selectedOptionId,
        isMarkedReview: nextState.isMarkedReview,
        isVisited: true,
        dwellMsDelta: 0,
        clientUpdatedAt: new Date().toISOString(),
      });
    }
  };

  const goToIndex = (nextIdx: number) => {
    recordDwellForCurrent();
    setConceptOpen(false);
    setCurrentIdx(nextIdx);
    setPaletteOpen(false);
  };

  const handlePauseResume = async () => {
    if (mode !== "FULL_LENGTH") return;
    await flushSync();
    const endpoint = status === "IN_PROGRESS" ? "pause" : "resume";
    const res = await fetch(`/api/attempts/${attemptId}/${endpoint}`, { method: "POST" });
    if (res.ok) {
      setStatus(status === "IN_PROGRESS" ? "PAUSED" : "IN_PROGRESS");
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (onDemoSubmit) {
      onDemoSubmit(answers, elapsedSeconds);
      return;
    }
    setSubmitting(true);
    recordDwellForCurrent();
    await flushSync();
    try {
      const res = await fetch(`/api/attempts/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey: idempotencyKeyRef.current }),
      });
      if (res.ok) {
        clearQueuedAnswers(attemptId);
        router.push(`/review/${attemptId}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const formattedTime = useMemo(() => {
    const mins = Math.floor(elapsedSeconds / 60);
    const secs = elapsedSeconds % 60;
    return `00:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [elapsedSeconds]);

  const progressPct = useMemo(() => {
    if (questions.length === 0) return 0;
    return Math.round(((currentIdx + 1) / questions.length) * 100);
  }, [currentIdx, questions.length]);

  if (!currentQuestion) {
    return <p className="p-4 font-serif text-sm text-[#1A1A1A]">No questions in this paper.</p>;
  }

  const currentAnswer = answers[currentQuestion.id];

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#FAF6EE] text-[#1A1A1A] lg:max-w-6xl">
      {/* Progress & Timer Strip */}
      <div className="border-b border-[#1A1A1A] bg-[#FDFBF7] px-4 py-3 lg:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#524E46]">
              {paperTitle}
            </p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <span className="font-mono text-xs font-bold">
                Q {currentIdx + 1} of {questions.length}
              </span>
              <div className="h-3 w-32 overflow-hidden rounded-sm border border-[#1A1A1A] bg-[#FAF6EE] sm:w-44">
                <div
                  className="hatched-progress h-full border-r border-[#1A1A1A]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono text-xs font-bold">{progressPct}%</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-md border border-[#1A1A1A] bg-[#FAF6EE] px-3 py-1.5 text-center font-mono">
              <p className="text-xs font-bold">⏱ {formattedTime}</p>
              <p className="text-[9px] uppercase tracking-wider text-[#524E46]">ELAPSED</p>
            </div>
            {mode === "FULL_LENGTH" && (
              <button
                type="button"
                onClick={handlePauseResume}
                className="min-h-[44px] rounded-md border border-[#1A1A1A] bg-[#FDFBF7] px-3 font-mono text-xs font-bold hover:bg-[#FEF08A]"
              >
                {status === "IN_PROGRESS" ? "Pause" : "Resume"}
              </button>
            )}
          </div>
        </div>
      </div>

      {(isOffline || syncing) && (
        <div
          role="status"
          className={`border-b border-[#1A1A1A] px-4 py-1.5 font-mono text-xs font-semibold ${
            isOffline ? "bg-[#FEF08A] text-[#1A1A1A]" : "bg-[#FDFBF7] text-[#1A1A1A]"
          }`}
        >
          {isOffline
            ? "Offline: answers are saved locally and will sync when reconnected."
            : "Syncing answers..."}
        </div>
      )}

      {/* Workspace: Left Sidebar Palette (Desktop) + Center Question Card */}
      <div className="flex-1 px-4 pb-28 pt-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:px-6 lg:py-6">
        <aside
          aria-label="Desktop question palette"
          className="hidden rounded-md border border-[#1A1A1A] bg-[#FDFBF7] p-4 lg:col-span-4 lg:block"
        >
          <p className="mb-3 font-mono text-xs font-bold uppercase tracking-wider">
            Question Palette
          </p>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const a = answers[q.id];
              const isCurrent = idx === currentIdx;
              const bg = isCurrent
                ? "bg-[#FEF08A] font-extrabold ring-1 ring-[#1A1A1A]"
                : a?.selectedOptionId
                  ? "bg-[#1A1A1A] text-[#FAF6EE]"
                  : a?.isMarkedReview
                    ? "bg-[#FEF08A]/50"
                    : "bg-[#FAF6EE]";
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  className={`min-h-[44px] rounded-md border border-[#1A1A1A] font-mono text-xs font-bold ${bg}`}
                >
                  {a?.selectedOptionId && !isCurrent ? `✓ ${idx + 1}` : idx + 1}
                </button>
              );
            })}
          </div>
        </aside>

        <div className="lg:col-span-8">
          {/* Lined Editorial Notebook Question Box */}
          <div className="notebook-lined rounded-md border border-[#1A1A1A] p-4 sm:p-5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#524E46]">
              {currentQuestion.origin === "PYQ"
                ? `[PYQ • ${currentQuestion.pyqYear ?? ""} • ${currentQuestion.pyqShiftOrSource ?? ""}]`
                : `[PRACTICE • ${currentQuestion.pyqShiftOrSource ?? "PYQ-INSPIRED"}]`}
            </p>

            <div className="mt-2 font-serif text-lg leading-snug text-[#1A1A1A] sm:text-xl">
              <MathText text={currentQuestion.stemMarkdown} />
            </div>

            {currentQuestion.showPlantCellSketch && <PlantCellSketch />}
          </div>

          {/* Four Option Cards */}
          <div className="mt-4 flex flex-col gap-2.5">
            {currentQuestion.optionsJson.map((opt) => {
              const selected = currentAnswer?.selectedOptionId === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={status !== "IN_PROGRESS"}
                  onClick={() => selectOption(opt.id)}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-md border border-[#1A1A1A] px-4 py-3 text-left transition ${
                    selected
                      ? "bg-[#FEF08A] text-[#1A1A1A]"
                      : "bg-[#FDFBF7] text-[#1A1A1A] hover:bg-[#FEF08A]/40"
                  }`}
                >
                  <div className="flex items-start gap-2.5 font-serif text-sm sm:text-base">
                    <span className="font-mono text-xs font-bold sm:text-sm">
                      {opt.id})
                    </span>
                    <MathText text={opt.markdown} className="flex-1" />
                  </div>
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-[#1A1A1A] bg-[#FAF6EE] font-mono text-xs font-bold"
                    >
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Action Buttons Row */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConceptOpen((v) => !v)}
              className="min-h-[44px] rounded-md border border-[#1A1A1A] bg-[#FDFBF7] px-3 font-mono text-xs font-semibold hover:bg-[#FEF08A]/50"
            >
              💡 Concept Note
            </button>
            <button
              type="button"
              onClick={toggleReview}
              className={`min-h-[44px] rounded-md border border-[#1A1A1A] px-3 font-mono text-xs font-semibold ${
                currentAnswer?.isMarkedReview
                  ? "bg-[#FEF08A]"
                  : "bg-[#FDFBF7] hover:bg-[#FEF08A]/50"
              }`}
            >
              📌 {currentAnswer?.isMarkedReview ? "Marked for Review" : "Mark for Review"}
            </button>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="min-h-[44px] rounded-md border border-[#1A1A1A] bg-[#FDFBF7] px-3 font-mono text-xs font-semibold lg:hidden"
            >
              ✏️ Question Grid
            </button>
          </div>

          {conceptOpen && (
            <div className="mt-3 rounded-md border border-[#1A1A1A] bg-[#FEF08A]/40 p-3 font-serif text-sm text-[#1A1A1A]">
              <p className="mb-1 font-mono text-[11px] font-bold uppercase">
                [Concept Note]
              </p>
              <MathText
                text={
                  currentQuestion.conceptNote ??
                  "Focus on eliminating statements that contradict core NCERT organelle/formula definitions."
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Bottom Footer Control Bar */}
      <footer className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center justify-between gap-2 border-t border-[#1A1A1A] bg-[#FDFBF7] px-3 py-2 lg:max-w-6xl lg:px-6">
        <button
          type="button"
          disabled={currentIdx === 0}
          onClick={() => goToIndex(currentIdx - 1)}
          className="min-h-[44px] rounded-md border border-[#1A1A1A] bg-[#FAF6EE] px-3 font-mono text-xs font-bold disabled:opacity-40"
        >
          ← Previous
        </button>

        <div className="text-center font-mono text-xs">
          <p className="font-bold">⏱ {formattedTime}</p>
          <p className="text-[11px] text-[#524E46]">
            {currentIdx + 1} / {questions.length}
          </p>
        </div>

        {currentIdx < questions.length - 1 ? (
          <button
            type="button"
            onClick={() => goToIndex(currentIdx + 1)}
            className="min-h-[44px] rounded-md border border-[#1A1A1A] bg-[#1A1A1A] px-4 font-mono text-xs font-bold text-[#FAF6EE] hover:bg-[#333333]"
          >
            Save &amp; Next →
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="min-h-[44px] rounded-md border border-[#1A1A1A] bg-[#1A1A1A] px-4 font-mono text-xs font-bold text-[#FAF6EE] disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Paper →"}
          </button>
        )}
      </footer>

      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question palette"
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/50"
        >
          <div className="w-full max-w-md border-t border-[#1A1A1A] bg-[#FAF6EE] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase">Question Palette</h2>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="min-h-[44px] min-w-[44px] font-mono text-xs font-bold"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const a = answers[q.id];
                const bg =
                  idx === currentIdx
                    ? "bg-[#FEF08A]"
                    : a?.selectedOptionId
                      ? "bg-[#1A1A1A] text-[#FAF6EE]"
                      : "bg-[#FDFBF7]";
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className={`min-h-[44px] rounded-md border border-[#1A1A1A] font-mono text-xs font-bold ${bg}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
