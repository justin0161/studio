"use client";

import { useTranslated } from "@/i18n/live";

/** Text with **bold** words and line breaks, translated as one sentence. No HTML is ever rendered. */
export function RichText({ text, strongClass = "font-semibold text-ink" }: { text: string; strongClass?: string }) {
  const t = useTranslated(text);
  return (
    <span data-no-translate className="contents">
      {t.split("\n").map((line, i) => (
        <span key={i} className="block [&+&]:mt-1.5">{line.split(/(\*\*[^*]+\*\*)/).map((part, j) =>
          part.startsWith("**") && part.endsWith("**") ? <strong key={j} className={strongClass}>{part.slice(2, -2)}</strong> : part)}</span>
      ))}
    </span>
  );
}
