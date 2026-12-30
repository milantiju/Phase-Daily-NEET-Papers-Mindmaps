import { MathText } from "@/components/math/MathText";

export interface CruxSheetContent {
  chapterTitle: string;
  subject: "PHYSICS" | "CHEMISTRY" | "BIOLOGY";
  weekTag: string;
  formulas: string[];
  highYieldPoints: string[];
  commonTraps: string[];
}

interface CruxSheetPageProps {
  content: CruxSheetContent;
}

/**
 * Strict 1-page A4 print layout.
 * Sized to 277mm content height (A4 297mm minus 2x10mm @page margins) with overflow: hidden
 * and break-after: page so weekly batches start each chapter on its own single page.
 */
export function CruxSheetPage({ content }: CruxSheetPageProps) {
  return (
    <article className="crux-a4-page mx-auto box-border flex h-[277mm] w-[190mm] flex-col justify-between overflow-hidden bg-white p-4 text-slate-900 print:m-0 print:break-after-page">
      <div>
        <header className="flex items-baseline justify-between border-b-2 border-slate-900 pb-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              {content.subject} · {content.weekTag}
            </p>
            <h1 className="text-lg font-extrabold leading-tight">
              {content.chapterTitle} — 1-Page Crux
            </h1>
          </div>
          <span className="text-[10px] font-semibold text-slate-500">
            NEET (UG) Revision
          </span>
        </header>

        <section className="mt-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            Core Formulas &amp; Relations
          </h2>
          <ul className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            {content.formulas.map((f, idx) => (
              <li key={idx} className="border-l-2 border-emerald-500 pl-2">
                <MathText text={f} />
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-3">
          <h2 className="text-xs font-bold uppercase tracking-wide text-slate-700">
            High-Yield Facts
          </h2>
          <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px]">
            {content.highYieldPoints.map((pt, idx) => (
              <li key={idx}>
                <MathText text={pt} />
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-3 rounded-lg border border-amber-300 bg-amber-50/60 p-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-amber-900">
            Common Exam Traps
          </h2>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-amber-950">
            {content.commonTraps.map((trap, idx) => (
              <li key={idx}>
                <MathText text={trap} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="border-t border-slate-200 pt-1.5 text-center text-[9px] text-slate-500">
        Strict 1-Page Chapter Crux · Verify exam-day rules against official NTA brochure.
      </footer>
    </article>
  );
}
