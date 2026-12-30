"use client";

interface BreakMemeCardProps {
  imageUrl: string;
  caption: string;
  subjectTag?: string | null;
}

export function BreakMemeCard({ imageUrl, caption, subjectTag }: BreakMemeCardProps) {
  return (
    <aside
      aria-label="Study break meme"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
    >
      <div className="flex items-center justify-between px-3 py-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          Break Corner {subjectTag ? `· ${subjectTag}` : ""}
        </span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={caption}
        className="max-h-64 w-full bg-white object-contain"
      />
      <p className="px-3 py-2.5 text-xs font-medium text-slate-700">{caption}</p>
    </aside>
  );
}
