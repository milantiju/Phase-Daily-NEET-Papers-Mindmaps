"use client";

import katex from "katex";
import { useMemo } from "react";

interface MathTextProps {
  text: string;
  className?: string;
}

export function MathText({ text, className = "" }: MathTextProps) {
  const html = useMemo(() => {
    const escaped = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Replace display math $$...$$ first, then inline $...$
    const withDisplay = escaped.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
      try {
        return katex.renderToString(expr.trim(), {
          displayMode: true,
          throwOnError: false,
        });
      } catch {
        return expr;
      }
    });

    return withDisplay.replace(/\$([^$\n]+?)\$/g, (_m, expr: string) => {
      try {
        return katex.renderToString(expr.trim(), {
          displayMode: false,
          throwOnError: false,
        });
      } catch {
        return expr;
      }
    });
  }, [text]);

  return (
    <span
      className={`break-words leading-relaxed ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
