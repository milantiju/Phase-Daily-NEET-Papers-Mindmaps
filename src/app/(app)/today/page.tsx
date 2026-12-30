import { TodayClient } from "@/components/today/TodayClient";
import { OFFICIAL_NTA_DISCLAIMER } from "@/server/domain/exam-config";

export default function TodayPage() {
  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-start justify-between gap-3 border-b border-[#1A1A1A] pb-3 md:items-center">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-[#1A1A1A] md:hidden">
            ✒ NEET Daily
          </h1>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#524E46]">
            DAILY SUBJECT MODE · TARGET: NEET (UG)
          </p>
        </div>
        <div
          aria-label="Daily streak"
          className="flex min-h-[36px] shrink-0 items-center rounded-full border border-[#1A1A1A] bg-[#FEF08A] px-3 font-mono text-xs font-bold text-[#1A1A1A]"
        >
          🔥 0d STREAK
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3 md:items-start">
        <TodayClient />

        <aside className="rounded-md border border-[#1A1A1A] bg-[#FDFBF7] p-4 text-xs leading-relaxed text-[#1A1A1A]">
          <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider">
            [EXAM RULES NOTICE]
          </p>
          <p className="font-serif text-sm leading-relaxed text-[#1A1A1A]">
            {OFFICIAL_NTA_DISCLAIMER}
          </p>
        </aside>
      </div>
    </div>
  );
}
