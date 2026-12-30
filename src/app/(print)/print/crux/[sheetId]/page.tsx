import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import {
  CruxSheetPage,
  type CruxSheetContent,
} from "@/components/crux/CruxSheetPage";
import { db } from "@/db/client";
import { cruxSheets } from "@/db/schema";

export default async function PrintCruxPage({
  params,
}: {
  params: Promise<{ sheetId: string }>;
}) {
  const { sheetId } = await params;
  const [sheet] = await db
    .select()
    .from(cruxSheets)
    .where(eq(cruxSheets.id, sheetId))
    .limit(1);

  if (!sheet) notFound();

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white">
      <style>{`@page { size: A4 portrait; margin: 10mm; }`}</style>
      <CruxSheetPage content={sheet.contentJson as unknown as CruxSheetContent} />
    </div>
  );
}
