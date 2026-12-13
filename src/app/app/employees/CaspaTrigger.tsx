"use client";

import type { CSSProperties, ReactNode } from "react";
import { toggleCaspa } from "@/components/helper/CaspaHelper";

/** Opens the Ask Ghozio chat from anywhere on the team page. */
export function CaspaTrigger({ className, style, children, label }: { className?: string; style?: CSSProperties; children: ReactNode; label?: string }) {
  return <button type="button" onClick={() => toggleCaspa()} aria-label={label} className={className} style={style}>{children}</button>;
}
