import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { cruxSheets } from "@/db/schema";

export default async function CruxPage() {
  let sheets: Array<typeof cruxSheets.$inferSelect> = [];
  try {
    sheets = await db
      .select()
      .from(cruxSheets)
      .where(eq(cruxSheets.status, "PUBLISHED"))
      .orderBy(desc(cruxSheets.createdAt))
      .limit(30);
  } catch {
    sheets = [];
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
          Weekly Revision
        </p>
        <h1 className="text-xl font-bold text-slate-900 md:text-2xl">
          1-Page Chapter Crux Sheets
        </h1>
        <p className="text-xs text-slate-500 md:text-sm">
          Each chapter is verified to fit cleanly on exactly 1 A4 page.
        </p>
      </header>

      {sheets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          No published crux sheets yet. Publish verified 1-page sheets via the admin pipeline.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {sheets.map((sheet) => (
            <li
              key={sheet.id}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="min-w-0 pr-3">
                <p className="text-[11px] font-semibold text-emerald-700">
                  {sheet.weekTag} · 1 Page Verified
                </p>
                <p className="truncate text-sm font-bold text-slate-900">{sheet.title}</p>
              </div>
              <Link
                href={`/print/crux/${sheet.id}`}
                target="_blank"
                className="flex min-h-[44px] shrink-0 items-center rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white"
              >
                Print / PDF
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
