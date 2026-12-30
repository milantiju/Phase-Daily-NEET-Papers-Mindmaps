"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SUBJECTS = ["BIOLOGY", "PHYSICS", "CHEMISTRY"] as const;
type Subject = (typeof SUBJECTS)[number];

const SUBJECT_LABELS: Record<Subject, string> = {
  BIOLOGY: "Biology — Cell Structure & Organelles",
  PHYSICS: "Physics — Kinematics & Rotation",
  CHEMISTRY: "Chemistry — Thermodynamics & Bonding",
};

export function TodayClient() {
  const router = useRouter();
  const [selectedSubject, setSelectedSubject] = useState<Subject>("BIOLOGY");
  const [starting, setStarting] = useState(false);

  const handleStart = async () => {
    if (starting) return;
    setStarting(true);
    try {
      const paperRes = await fetch(
        `/api/papers/today?subjectOverride=${selectedSubject}`,
      );
      if (paperRes.ok) {
        const paperData = await paperRes.json();
        if (paperData?.paper?.id) {
          const attemptRes = await fetch("/api/attempts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paperId: paperData.paper.id }),
          });
          if (attemptRes.ok) {
            const attemptData = await attemptRes.json();
            if (attemptData?.attempt?.id) {
              router.push(`/attempt/${attemptData.attempt.id}`);
              return;
            }
          }
        }
      }
    } catch {
      // Fallback to local sample practice runner when DB/auth is not yet configured
    } finally {
      setStarting(false);
    }

    router.push(`/attempt/demo?subject=${selectedSubject}`);
  };

  return (
    <section className="notebook-lined rounded-md border border-[#1A1A1A] p-4 md:col-span-2 md:p-6">
      <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#524E46]">
        [DAILY SUBJECT ROTATION]
      </p>
      <h2 className="mt-1 font-serif text-xl font-bold text-[#1A1A1A] md:text-2xl">
        {SUBJECT_LABELS[selectedSubject]}
      </h2>

      <div
        className="mt-4 flex flex-wrap gap-2"
        role="group"
        aria-label="Manual subject override"
      >
        {SUBJECTS.map((subject) => {
          const active = selectedSubject === subject;
          return (
            <button
              key={subject}
              type="button"
              onClick={() => setSelectedSubject(subject)}
              className={`min-h-[44px] rounded-md border border-[#1A1A1A] px-3.5 font-mono text-xs font-bold transition ${
                active
                  ? "bg-[#FEF08A] text-[#1A1A1A]"
                  : "bg-[#FDFBF7] text-[#1A1A1A] hover:bg-[#FEF08A]/50"
              }`}
            >
              {active ? `✓ ${subject}` : subject}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={starting}
        onClick={handleStart}
        className="mt-5 flex min-h-[48px] w-full items-center justify-center rounded-md border border-[#1A1A1A] bg-[#1A1A1A] px-5 font-mono text-sm font-bold text-[#FAF6EE] hover:bg-[#333333] disabled:opacity-60 md:w-auto md:px-8"
      >
        {starting ? "Loading Paper..." : "Start Today's Paper →"}
      </button>
    </section>
  );
}
