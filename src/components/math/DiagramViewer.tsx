"use client";

import { useState } from "react";

interface DiagramViewerProps {
  src: string;
  alt: string;
}

export function DiagramViewer({ src, alt }: DiagramViewerProps) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <div className="my-3">
      <button
        type="button"
        onClick={() => setZoomed(true)}
        aria-label={`Zoom diagram: ${alt}`}
        className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-2 text-left"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="mx-auto max-h-56 w-auto max-w-full object-contain"
        />
        <span className="mt-1 block text-center text-[11px] font-medium text-slate-500">
          Tap to zoom diagram
        </span>
      </button>

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed diagram viewer"
          className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4"
        >
          <div className="flex items-center justify-between pb-3 text-white">
            <p className="line-clamp-1 text-xs text-slate-300">{alt}</p>
            <button
              type="button"
              onClick={() => setZoomed(false)}
              className="min-h-[44px] min-w-[44px] rounded-lg bg-white/15 px-3 text-sm font-semibold text-white"
            >
              Close
            </button>
          </div>
          <div className="flex flex-1 items-center justify-center overflow-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={alt}
              className="max-h-full max-w-none touch-pinch-zoom object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
