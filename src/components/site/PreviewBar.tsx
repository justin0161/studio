"use client";

import { useSyncExternalStore } from "react";

const framed = () => window.self !== window.top;

/** The "Draft preview" bar, left out when the preview is shown inside the app (Maxxe's chat). */
export function PreviewBar({ id }: { id: string }) {
  const inFrame = useSyncExternalStore(() => () => {}, framed, () => true);
  if (inFrame) return null;
  return (
    <div className="sticky top-0 z-[60] flex items-center justify-center gap-3 bg-ink px-4 py-1.5 text-xs text-white">
      <span className="rounded bg-white/15 px-1.5 py-0.5 font-medium">Draft preview</span>
      <span className="hidden sm:inline">Only people in your workspace can see this page.</span>
      <a href={`/app/edit/${id}`} className="underline">Back to editor</a>
    </div>
  );
}
