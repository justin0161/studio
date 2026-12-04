"use client";

import { useEffect, useSyncExternalStore } from "react";

// Lets React components translate a whole sentence before rendering it. The DOM
// translator works on single text nodes, so text with **bold** words (split into
// several nodes) would otherwise stay in English. Components that use this mark
// their output data-no-translate so it isn't translated twice.

type Lookup = (text: string) => string | null;
let lookup: Lookup | null = null;
let request: ((text: string) => void) | null = null;
let version = 0;
const subs = new Set<() => void>();

/** Called by the Translator whenever its dictionary changes (null when it stops). */
export function setLiveTranslator(l: Lookup | null, r: ((text: string) => void) | null) {
  lookup = l;
  request = r;
  version++;
  subs.forEach((s) => s());
}

const subscribe = (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; };

/** The text in the reader's language, or the English source until a translation arrives. */
export function useTranslated(text: string): string {
  useSyncExternalStore(subscribe, () => version, () => 0);
  const out = lookup?.(text) ?? null;
  useEffect(() => { if (out == null) request?.(text); }, [out, text]);
  return out ?? text;
}
