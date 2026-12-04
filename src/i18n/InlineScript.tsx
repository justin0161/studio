"use client";

// A script that runs while the HTML is parsed, before the first paint.
// On the client it is inert text, so React doesn't run it twice.
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
