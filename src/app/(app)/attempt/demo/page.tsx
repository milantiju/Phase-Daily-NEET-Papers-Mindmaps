"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ExamRunner,
  type RunnerAnswerState,
  type RunnerQuestion,
} from "@/components/exam-runner/ExamRunner";
import { MathText } from "@/components/math/MathText";

interface DemoQuestion extends RunnerQuestion {
  correctOptionId: string;
  explanationMarkdown: string;
}

const DEMO_BANK: Record<"BIOLOGY" | "PHYSICS" | "CHEMISTRY", DemoQuestion[]> = {
  BIOLOGY: [
    {
      id: "demo-bio-1",
      origin: "PRACTICE",
      pyqYear: null,
      pyqShiftOrSource: "SAMPLE_DO_NOT_USE_AS_PYQ · BOTANY",
      stemMarkdown:
        "Which of the following statements is correct regarding the structure of a typical plant cell and its organelles?",
      showPlantCellSketch: true,
      conceptNote:
        "Chloroplasts and mitochondria are semiautonomous double-membrane organelles; ribosomes are non-membrane bound.",
      optionsJson: [
        {
          id: "A",
          markdown:
            "Chloroplasts are double-membrane bound organelles with thylakoids arranged in grana.",
        },
        {
          id: "B",
          markdown:
            "Mitochondria have single membranes with non-folding internal matrix.",
        },
        {
          id: "C",
          markdown:
            "Ribosomes are membrane-bound organelles found only in eukaryotic plant cells.",
        },
        {
          id: "D",
          markdown:
            "The middle lamella is composed primarily of lipid-rich cellulose fibrils.",
        },
      ],
      correctOptionId: "A",
      explanationMarkdown:
        "Chloroplasts have a double membrane envelope enclosing stroma and stacked thylakoids (grana). Mitochondria are also double-membraned with cristae, ribosomes lack membranes, and the middle lamella is mainly calcium pectate.",
    },
    {
      id: "demo-bio-2",
      origin: "PRACTICE",
      pyqYear: null,
      pyqShiftOrSource: "SAMPLE_DO_NOT_USE_AS_PYQ · CELL CYCLE",
      stemMarkdown:
        "During which phase of the eukaryotic cell cycle does DNA replication take place?",
      conceptNote: "DNA content doubles from 2C to 4C in S phase while chromosome number stays 2n.",
      optionsJson: [
        { id: "A", markdown: "$G_1$ phase" },
        { id: "B", markdown: "$S$ phase" },
        { id: "C", markdown: "$G_2$ phase" },
        { id: "D", markdown: "$M$ phase" },
      ],
      correctOptionId: "B",
      explanationMarkdown:
        "DNA synthesis (replication) occurs during the Synthesis ($S$) phase of interphase.",
    },
  ],
  PHYSICS: [
    {
      id: "demo-phy-1",
      origin: "PRACTICE",
      pyqYear: null,
      pyqShiftOrSource: "SAMPLE_DO_NOT_USE_AS_PYQ · KINEMATICS",
      stemMarkdown:
        "A particle is projected with speed $u$ at angle $45^\\circ$ to the horizontal. What is the ratio of maximum height $H$ to horizontal range $R$?",
      conceptNote: "Use $H = \\frac{u^2 \\sin^2\\theta}{2g}$ and $R = \\frac{u^2 \\sin 2\\theta}{g}$.",
      optionsJson: [
        { id: "A", markdown: "$1:2$" },
        { id: "B", markdown: "$1:4$" },
        { id: "C", markdown: "$1:1$" },
        { id: "D", markdown: "$2:1$" },
      ],
      correctOptionId: "B",
      explanationMarkdown:
        "At $\\theta = 45^\\circ$, $H = \\frac{u^2}{4g}$ and $R = \\frac{u^2}{g}$, so $H:R = 1:4$.",
    },
    {
      id: "demo-phy-2",
      origin: "PRACTICE",
      pyqYear: null,
      pyqShiftOrSource: "SAMPLE_DO_NOT_USE_AS_PYQ · ROTATION",
      stemMarkdown:
        "The moment of inertia of a uniform solid sphere of mass $M$ and radius $R$ about its diameter is:",
      optionsJson: [
        { id: "A", markdown: "$\\frac{2}{5}MR^2$" },
        { id: "B", markdown: "$\\frac{2}{3}MR^2$" },
        { id: "C", markdown: "$\\frac{1}{2}MR^2$" },
        { id: "D", markdown: "$MR^2$" },
      ],
      correctOptionId: "A",
      explanationMarkdown:
        "For a solid sphere about a diameter, $I = \\frac{2}{5}MR^2$ (hollow spherical shell is $\\frac{2}{3}MR^2$).",
    },
  ],
  CHEMISTRY: [
    {
      id: "demo-chem-1",
      origin: "PRACTICE",
      pyqYear: null,
      pyqShiftOrSource: "SAMPLE_DO_NOT_USE_AS_PYQ · THERMODYNAMICS",
      stemMarkdown:
        "For a spontaneous process at constant temperature and pressure, the Gibbs free energy change $\\Delta G$ satisfies:",
      optionsJson: [
        { id: "A", markdown: "$\\Delta G > 0$" },
        { id: "B", markdown: "$\\Delta G = 0$" },
        { id: "C", markdown: "$\\Delta G < 0$" },
        { id: "D", markdown: "$\\Delta H > 0$ always" },
      ],
      correctOptionId: "C",
      explanationMarkdown:
        "At constant $T$ and $P$, a process is thermodynamically spontaneous when $\\Delta G < 0$.",
    },
  ],
};

function DemoAttemptInner() {
  const searchParams = useSearchParams();
  const rawSubject = searchParams.get("subject")?.toUpperCase();
  const subject: "BIOLOGY" | "PHYSICS" | "CHEMISTRY" =
    rawSubject === "PHYSICS" || rawSubject === "CHEMISTRY"
      ? rawSubject
      : "BIOLOGY";

  const questions = useMemo(() => DEMO_BANK[subject], [subject]);
  const [submitted, setSubmitted] = useState<{
    answers: Record<string, RunnerAnswerState>;
    elapsedSeconds: number;
  } | null>(null);

  if (submitted) {
    let score = 0;
    let correct = 0;
    let attempted = 0;
    for (const q of questions) {
      const sel = submitted.answers[q.id]?.selectedOptionId ?? null;
      if (sel) {
        attempted += 1;
        if (sel === q.correctOptionId) {
          correct += 1;
          score += 4;
        } else {
          score -= 1;
        }
      }
    }
    const accuracy = attempted === 0 ? 0 : Math.round((correct / attempted) * 100);

    return (
      <div className="flex flex-col gap-5">
        <header className="flex items-center justify-between border-b border-[#1A1A1A] pb-3">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#524E46]">
              [SAMPLE_DO_NOT_USE_AS_PYQ · PRACTICE REVIEW]
            </p>
            <h1 className="font-serif text-xl font-bold text-[#1A1A1A] md:text-2xl">
              {subject} Demo Results
            </h1>
          </div>
          <Link
            href="/today"
            className="flex min-h-[44px] items-center rounded-md border border-[#1A1A1A] bg-[#1A1A1A] px-4 font-mono text-xs font-bold text-[#FAF6EE]"
          >
            Back to Today
          </Link>
        </header>

        <section className="grid grid-cols-3 gap-3 rounded-md border border-[#1A1A1A] bg-[#FDFBF7] p-4 font-mono">
          <div>
            <p className="text-xs text-[#524E46]">SCORE</p>
            <p className="text-2xl font-bold">{score}</p>
          </div>
          <div>
            <p className="text-xs text-[#524E46]">ACCURACY</p>
            <p className="text-2xl font-bold">{accuracy}%</p>
          </div>
          <div>
            <p className="text-xs text-[#524E46]">TIME</p>
            <p className="text-2xl font-bold">{submitted.elapsedSeconds}s</p>
          </div>
        </section>

        <div className="flex flex-col gap-3">
          {questions.map((q, idx) => {
            const sel = submitted.answers[q.id]?.selectedOptionId ?? null;
            const isRight = sel === q.correctOptionId;
            return (
              <article
                key={q.id}
                className="notebook-lined rounded-md border border-[#1A1A1A] p-4"
              >
                <div className="mb-2 flex items-center justify-between font-mono text-[11px] font-bold">
                  <span className="rounded-sm border border-[#1A1A1A] bg-[#FEF08A] px-2 py-0.5">
                    Q{idx + 1} · PRACTICE
                  </span>
                  <span>
                    {!sel ? "UNATTEMPTED (0)" : isRight ? "✓ CORRECT (+4)" : "✕ INCORRECT (-1)"}
                  </span>
                </div>
                <div className="font-serif text-base text-[#1A1A1A]">
                  <MathText text={q.stemMarkdown} />
                </div>
                <p className="mt-2 font-mono text-xs font-bold text-[#524E46]">
                  Your answer: {sel ?? "None"} · Correct: {q.correctOptionId}
                </p>
                <div className="mt-2 rounded-sm border border-[#1A1A1A] bg-[#FAF6EE] p-2.5 font-serif text-xs text-[#1A1A1A]">
                  <MathText text={q.explanationMarkdown} />
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <ExamRunner
      attemptId="demo"
      paperTitle={`SUBJECT: ${subject} • SAMPLE PRACTICE (DEMO)`}
      mode="DAILY_SUBJECT"
      initialStatus="IN_PROGRESS"
      initialElapsedSeconds={0}
      questions={questions}
      initialAnswers={{}}
      onDemoSubmit={(answers, elapsedSeconds) =>
        setSubmitted({ answers, elapsedSeconds })
      }
    />
  );
}

export default function DemoAttemptPage() {
  return (
    <Suspense fallback={<p className="p-4 font-mono text-sm">Loading sample paper...</p>}>
      <DemoAttemptInner />
    </Suspense>
  );
}
